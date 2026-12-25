/* Nuevas reglas oficiales: las reglas opcionales que añaden los suplementos de Ars Magica y que el máster enciende o apaga para toda la saga en
   «Opciones» → «Nuevas reglas oficiales» (master.js). De entrada están todas apagadas: la web sigue el libro básico.
   Cada libro es una entrada de REGLAS_OF con sus reglas clasificadas en grupos plegables: { k, n, pag, sec (su pestaña en la página del libro), desc (qué
   cambia en la web) }, y el código que aplica una pregunta reglaOf('clave'). Las que no son de combate traen además calc (las pestañas del libro cuyas
   calculadoras usa) y en (dónde salen: 'pj', 'alianza', 'master'): las pinta reglaspanel.js. Se guardan en saga/estado, en reglasOf: { clave: true }.
   Las de combate salen en «Combate y equipo» con la casilla «Combate» (modocombate.js) y, las que tocan, en el asistente del máster (combate.js). */
import { h, load, store } from '../base.js';
import { KEYP, S } from './state.js';

export const REGLAS_OF = [
  { libro: 'Lords of Men', es: 'Señores de Hombres', url: 'lords-of-men', grupos: [
    { k: 'asalto', n: 'Combate: el asalto y el movimiento', donde: 'En la ficha: «Combate y equipo», casilla «Combate».', reglas: [
      { k: 'lom-rapidas', n: 'Acciones rápidas', pag: '118 y 124', sec: 'e-ronda', desc: 'Una acción rápida además de la normal en cada turno, o hasta cuatro en lugar de ella: desenvainar, dar una orden, levantarse… También disparar un arco ya tensado o una ballesta ya cargada.' },
      { k: 'lom-interrumpir', n: 'Interrumpir acciones', pag: '118-120', sec: 'e-interrupciones', desc: 'Quien ha retrasado su acción puede adelantarse a la de otro con un Total de Prioridad: Rapidez + Habilidad − Carga + dado de estrés.' },
      { k: 'lom-carga-interr', n: 'Interrumpir una carga', pag: '123', sec: 'e-ataque', desc: 'Quien ha retrasado su acción puede apartarse de una carga a pie, o atacar a quien carga antes de que llegue. No hace falta encender «Interrumpir acciones».' },
      { k: 'lom-lanzrapido', n: 'Lanzamiento rápido como interrupción', pag: '120', sec: 'e-interrupciones', desc: 'El lanzamiento rápido se tira contra la Prioridad de aquel a quien interrumpes, y no contra su Iniciativa. No hace falta haber retrasado la acción.' },
      { k: 'lom-movimiento', n: 'Movimiento táctico y carga a pie', pag: '120-123', sec: 'e-movimiento', desc: 'Los pasos por asalto al andar, ir deprisa y correr, según Rapidez y Carga, y la carga a pie: moverse y atacar en el mismo asalto gastando Fatiga.' },
      { k: 'lom-interceptar', n: 'Defensores que interceptan', pag: '122', sec: 'e-trabarse', desc: 'Defender a otro deja de ser automático: el defensor tiene que ganar la Prioridad a cada atacante. No hace falta encender «Interrumpir acciones».' },
      { k: 'lom-temeraria', n: 'Desenganche temerario', pag: '123', sec: 'e-desenganche', desc: 'Se puede dar la espalda y marcharse sin tirar, a cambio de un ataque libre del rival contra Defensa 0.' },
      { k: 'lom-sin-traba', n: 'Los proyectiles no traban', pag: '122', sec: 'e-trabarse', desc: 'Solo te traba en combate un rival cuerpo a cuerpo: para retirarte no cuenta quien te tiene a tiro.' },
      { k: 'lom-trabado-sin-tiro', n: 'Sin disparar trabado cuerpo a cuerpo', pag: '122', sec: 'e-trabarse', desc: 'Quien está trabado cuerpo a cuerpo no puede hacer ataques con proyectiles hasta que se retire.' }] },
    { k: 'ataque', n: 'Combate: ataque, defensa y maniobras', donde: 'En la ficha: «Combate y equipo», casilla «Combate».', reglas: [
      { k: 'lom-maniobras', n: 'Maniobras especiales', pag: '132-133', sec: 'e-maniobras', desc: 'Cambia las maniobras del libro básico por las ocho de su tabla: derribar o lanzar, agarrar, inmovilizar, placar, desarmar, quitar un objeto, desmontar a un jinete y arrebatar el arma, con la Ventaja que pide cada una y cómo se resisten.' },
      { k: 'lom-evasion', n: 'Evasión', pag: '125', sec: 'e-evasion', desc: 'Una cifra nueva para esquivar: Rapidez + Pelea − Tamaño − Carga + escudo. Vale contra cualquier ataque; la Defensa con armas queda solo para el cuerpo a cuerpo.' },
      { k: 'lom-defensa-fija', n: 'Defensa sin dados', pag: '124', sec: 'e-ataque', desc: 'La Defensa (y la Evasión) lleva un 6 fijo en lugar del dado de estrés: el combate va más rápido y no hay pifias al defender. También en el asistente de combate del máster.' },
      { k: 'lom-def-proyectil', n: 'Sin Defensa con armas de proyectiles', pag: '124-125', sec: 'e-ataque', desc: 'Con un arco, una honda, un cuchillo o una piedra en la mano se defiende con Pelea; con jabalina o hacha arrojadiza, con Un arma. Cambia la Defensa de esas armas en la ficha.' },
      { k: 'lom-situaciones', n: 'Cobertura, ocultación y altura', pag: '129-131', sec: 'e-situaciones', desc: 'Los bonos por ponerse a cubierto, no verse bien o luchar desde más arriba, para elegirlos al tirar.' },
      { k: 'lom-constriccion', n: 'Ataques de constricción', pag: '124', sec: 'e-ataque', desc: 'Las criaturas pueden estrangular a quien sea de menor Tamaño, con las reglas de la presa. Sale en la ficha de las criaturas.' }] },
    { k: 'caballo', n: 'Combate: a caballo', donde: 'En la ficha: «Combate y equipo», casilla «Combate».', reglas: [
      { k: 'lom-montado', n: 'Combate montado', pag: '126-128', sec: 'e-montado', desc: 'La carga a caballo, resistir su impacto (Shock of the Charge) y disparar desde la silla con el malus del aire del caballo.' },
      { k: 'lom-caballo-def', n: 'Defensa del caballo en movimiento', pag: '126 y 128', sec: 'e-caballos', desc: 'Cuanto más rápido va el caballo, más cuesta darles a él y a su jinete con proyectiles: +1 al paso o al trote, +3 a medio galope y +6 al galope. Con la Evasión encendida, se suma a la Evasión.' },
      { k: 'lom-saltar-silla', n: 'Subir de un salto a la silla', pag: '129', sec: 'e-caballos', desc: 'Fuerza + Atletismo − Carga + dado de estrés contra 6 para montar de un salto. Con «Acciones rápidas» encendida es una acción rápida.' }] },
    { k: 'heridas', n: 'Combate: heridas', donde: 'En la ficha: «Combate y equipo», casilla «Combate».', reglas: [
      { k: 'lom-contusiones', n: 'Combate no letal con contusiones', pag: '131-132', sec: 'e-nolethal', desc: 'Los golpes no letales dejan contusiones (Bruises) en lugar de quitar Fatiga: restan como las heridas y se curan en horas. Se apuntan en la ficha y las aplica la refriega del asistente del máster.' },
      { k: 'lom-secuelas', n: 'Secuelas de las heridas graves', pag: '125', sec: 'e-heridas', desc: 'Al recibir una herida que incapacita, Vitalidad + dado de estrés ≥ 6 o queda una secuela: un Defecto Menor.' },
      { k: 'lom-mitigar', n: 'Mitigar heridas mortales', pag: '126', sec: 'e-heridas', desc: 'El narrador puede cambiar una herida mortal o que incapacita por otra menos grave y un Defecto permanente. La ficha lo recuerda con sus equivalencias.' }] },
    { k: 'grupos', n: 'Combate: mandar un grupo', donde: 'En la ficha: «Combate y equipo», casilla «Combate».', reglas: [
      { k: 'lom-lider', n: 'Entrenamiento acelerado y mando del líder', pag: '133-134', sec: 'e-grupos', desc: 'Un buen líder puede hacer que un grupo luche unido antes de que acabe la estación: Comunicación + Liderazgo, más difícil cuanto menos tiempo haya.' },
      { k: 'lom-moral', n: 'Moral y disciplina de los grupos', pag: '134-135', sec: 'e-moral', desc: 'El líder tira por el grupo cuando se ve tentado de romper la formación o cuando las cosas van mal. Si falla, el grupo queda desordenado y luego desbandado. También reagruparlo, cambiar la vanguardia y tomar el mando.' }] },
    { k: 'armas', n: 'Armas y armaduras', donde: 'En la ficha: «Combate y equipo», casilla «Combate».', reglas: [
      { k: 'lom-choque', n: 'El choque de armas', pag: '138', sec: 'f-clash', desc: 'Si el Ataque cuerpo a cuerpo iguala justo la Defensa, puede romperse un arma o un escudo. La ventana de tirar lo avisa y sale un movimiento para la tirada de rotura.' },
      { k: 'lom-otro-extremo', n: 'Probar con el otro extremo', pag: '138', sec: 'f-reglas', desc: 'Usar el arma para hacer su segundo tipo de daño, como dar un tajo con un arma hecha para pinchar, resta 1 al Ataque. Se marca al tirar.' },
      { k: 'lom-embotadas', n: 'Armas embotadas y de piedra', pag: '138', sec: 'f-reglas', desc: 'Un arma embotada para torneo hace 3 menos de Daño, y una de piedra, 2 menos (sin bajar de +1 el modificador del arma). Se elige al tirar.' },
      { k: 'lom-ballestas', n: 'Ballestas', pag: '138-139', sec: 'f-proyectil', desc: 'Cargar una ballesta es una acción prolongada: de uno a seis asaltos según el mecanismo y la Fuerza. Sustituye a los minutos de «Alianzas», y las ballestas de ese libro dejan de sumar la Fuerza al Daño, como las de este.' },
      { k: 'lom-sin-yelmo', n: 'Combatir sin yelmo', pag: '141', sec: 'f-materiales', desc: 'Con la cabeza descubierta hay un dado de pifia más en la Defensa cuerpo a cuerpo y en la Evasión. Se marca al tirar.' },
      { k: 'lom-armadura', n: 'Diseño complejo de armaduras', pag: '142', sec: 'f-compleja', desc: 'Una armadura hecha por piezas: qué material cubre cada parte del cuerpo y qué Protección y Carga salen. Se abre desde la ventana de la armadura, en «Combate y equipo».' }] },
    { k: 'politica', n: 'Política y nobleza', reglas: [
      { k: 'lom-gratitud', n: 'Sistema de Gratitud', pag: '7-8', sec: 'a-gratitud', calc: ['a-gratitud'], en: ['pj'], desc: 'Servir a un señor más allá de lo debido da puntos de Gratitud, que se cambian por cargos, tierras o ascensos.' },
      { k: 'lom-sequito', n: 'Séquito y mesnie', pag: '9-12', sec: 'a-poder', calc: ['a-poder', 'a-militar'], en: ['pj', 'master'], desc: 'Cuánta gente acompaña a un señor según su rango, y la tirada para recordar a un señor y a los suyos.' },
      { k: 'lom-familia', n: 'Familia noble', pag: '9-10', sec: 'a-familia', calc: ['a-familia'], en: ['master'], desc: 'Genera los hermanos de un noble: cuántos son, su orden, su Lealtad al cabeza de familia y a qué edad mueren.' },
      { k: 'lom-intriga', n: 'Crímenes por encargo e intriga indirecta', pag: '13-14', sec: 'a-criminales', calc: ['a-criminales'], en: ['pj'], desc: 'El precio de un asesinato, un secuestro o un sabotaje, y lo que tarda y cuesta averiguar algo con Inteligencia + Intriga.' },
      { k: 'lom-vasallos', n: 'Vasallos, escudaje y viudas', pag: '17-20 y 28', sec: 'a-vasallos', calc: ['a-vasallos', 'a-mujeres'], en: ['master'], desc: 'Lo que debe un vasallo a su señor: caballeros, relevo, ayudas y escudaje. También la parte de las tierras que conserva una viuda.' },
      { k: 'lom-afinidad', n: 'Afinidad', pag: '20-22', sec: 'a-afinidad', calc: ['a-afinidad'], en: ['pj'], desc: 'El noble que encabeza una región suma de +1 a +5 a sus tiradas sociales en ella, y puede tomarle el pulso a una clase.' },
      { k: 'lom-agentes', n: 'Agentes', pag: '22-25', sec: 'a-agentes', calc: ['a-agentes', 'a-reclutar'], en: ['pj'], desc: 'Cuántos agentes puede llevar un personaje, lo que cuesta ganarlos, encargarles tareas y reforzar su Vínculo.' },
      { k: 'lom-reputacion', n: 'Reputación noble', pag: '25-27', sec: 'a-reputacion', calc: ['a-reputacion'], en: ['pj'], desc: 'Una Reputación propia de los nobles, que crece con las grandes hazañas, la guerra y las cruzadas, y la tirada para saber qué se dice de alguien.' },
      { k: 'lom-titulos', n: 'Lo que sostiene un título', pag: '30-33', sec: 'a-fr-bajos', calc: ['a-fr-bajos'], en: ['master'], desc: 'Los feudos, las tropas, el dinero y las estaciones libres de cada título, de un señor con un solo feudo al rey.' },
      { k: 'lom-autoridades', n: 'Resistencia Mágica de reyes y prelados', pag: '40-41', sec: 'a-nobles', calc: ['a-nobles'], en: ['master'], desc: 'El papa, los cardenales, los arzobispos y los reyes coronados tienen Resistencia Mágica, y un quinto de ella se suma a su Absorción.' }] },
    { k: 'ocio', n: 'Ocio noble', reglas: [
      { k: 'lom-domar', n: 'Domar criaturas', pag: '51', sec: 'b-domado', calc: ['b-domado'], en: ['pj'], desc: 'Domar animales por estaciones y enseñarles Habilidades nuevas.' },
      { k: 'lom-caza', n: 'Caza con jauría', pag: '51-53', sec: 'b-jauria', calc: ['b-jauria'], en: ['pj'], desc: 'La búsqueda de la presa y la asamblea, paso a paso.' },
      { k: 'lom-cetreria', n: 'Cetrería', pag: '57-59', sec: 'b-cetreria', calc: ['b-cetreria'], en: ['pj'], desc: 'Presencia + Manejo de animales al soltar el halcón, con lo que consigue según la tirada.' },
      { k: 'lom-patronazgo', n: 'Patronazgo', pag: '63-64', sec: 'b-patronazgo', calc: ['b-patronazgo'], en: ['pj'], desc: 'Qué se anota cuando un noble patrocina a un artista, a la Iglesia o a otro noble.' },
      { k: 'lom-torneos', n: 'Torneos', pag: '64-69', sec: 'b-torneo', calc: ['b-torneo', 'b-combate-torneo', 'b-melee', 'b-premios'], en: ['pj', 'master'], desc: 'Lo que cuesta organizar un torneo, la tabla de sucesos de la melé, los rescates, los premios y la Reputación que se gana.' },
      { k: 'lom-establos', n: 'Perreras, halconeras y cuadras', pag: '58-61', sec: 'b-establecimientos', calc: ['b-establecimientos'], en: ['alianza'], desc: 'Un establecimiento con su capacidad, su mantenimiento y su personal, la tirada de invierno y lo que pasa si no se paga.' },
      { k: 'lom-animales', n: 'Carga y vejez de perros y caballos', pag: '51 y 55-57', sec: 'b-caballos', calc: ['b-perros', 'b-caballos'], en: ['alianza'], desc: 'Cuánto carga un caballo y las tiradas de envejecimiento de perros y caballos.' },
      { k: 'lom-casa', n: 'Gastos de la casa de un caballero', pag: '70', sec: 'b-dinero', calc: ['b-dinero'], en: ['pj'], desc: 'Los ingresos y los gastos de un año de un caballero con sus feudos, en libras míticas.' }] },
    { k: 'senorios', n: 'Señoríos y campesinos', reglas: [
      { k: 'lom-senorio', n: 'El señorío y sus tierras', pag: '71-79', sec: 'c-feudo', calc: ['c-feudo', 'c-mesuage', 'c-tierras'], en: ['alianza'], desc: 'Las medidas de tierra, la aldea típica, el salón, las cosechas y los rebaños.' },
      { k: 'lom-derechos', n: 'Derechos del señor y tribunal', pag: '79-82', sec: 'c-derechos', calc: ['c-derechos', 'c-tribunal'], en: ['alianza'], desc: 'El reparto de los tributos entre los villanos según su tierra y los costes del tribunal señorial.' },
      { k: 'lom-mejoras', n: 'Roturar y comprar tierras', pag: '84-86', sec: 'c-mejoras', calc: ['c-mejoras'], en: ['alianza'], desc: 'Lo que se tarda en ganar tierra de labor al bosque y lo que cuesta comprarla.' },
      { k: 'lom-campesinos', n: 'Campesinos, oficios y casas', pag: '88-92', sec: 'c-clases', calc: ['c-clases', 'c-oficios', 'c-vida'], en: ['alianza'], desc: 'Los días de trabajo que debe un villano, los que se quedan sin faena, los sueldos de los oficiales y las casas.' },
      { k: 'lom-diezmos', n: 'Diezmos', pag: '93', sec: 'c-pecados1', calc: ['c-pecados1'], en: ['alianza'], desc: 'El diezmo de una cosecha y cómo se reparte.' },
      { k: 'lom-manumision', n: 'Comprar la libertad', pag: '97', sec: 'c-manumision', calc: ['c-manumision'], en: ['alianza'], desc: 'El precio de la manumisión de un siervo.' },
      { k: 'lom-ano-agricola', n: 'El año agrícola', pag: '98-101', sec: 'c-ano', calc: ['c-ano'], en: ['alianza'], desc: 'Las faenas y las fiestas de cada mes y los días de siega del heno.' }] },
    { k: 'guerra', n: 'Ejércitos, batallas y asedios', reglas: [
      { k: 'lom-ejercito', n: 'Reunir un ejército', pag: '102-104', sec: 'd-ejercito', calc: ['d-ejercito', 'd-aliados', 'd-merc'], en: ['master'], desc: 'Los grupos de combate que aporta cada título, los aliados que acuden y los mercenarios que se pueden pagar.' },
      { k: 'lom-batalla', n: 'Batallas por eventos', pag: '104-109', sec: 'd-eventos', calc: ['d-despliegue', 'd-eventos', 'd-ejemplos', 'd-unidades', 'd-magia', 'd-secuelas'], en: ['master'], desc: 'La batalla en tres momentos decididos por los personajes: ventaja del terreno, peso numérico, maniobra, enemigo y bajas.' },
      { k: 'lom-castillos', n: 'Castillos', pag: '109-112', sec: 'd-castillos', calc: ['d-castillos', 'd-ficha'], en: ['master', 'alianza'], desc: 'Lo que cuesta levantar un castillo, y su guarnición, sus defensas y sus suministros.' },
      { k: 'lom-asedio', n: 'Asedios', pag: '112-116', sec: 'd-bloqueo', calc: ['d-bloqueo', 'd-minado', 'd-maquinas', 'd-escalada', 'd-eventos-asedio', 'd-secuelas-asedio'], en: ['master'], desc: 'Bloqueo y suministros, minas, máquinas de asedio, escalada y salida, y la magia de asedio.' }] } ] }
];
REGLAS_OF.forEach(L => { L.reglas = L.grupos.flatMap(g => g.reglas); });
const TODAS = REGLAS_OF.flatMap(l => l.reglas);
const reglasOf = () => { const o = S.estado && S.estado.reglasOf; return o && typeof o === 'object' ? o : {}; };
export const reglaOf = k => reglasOf()[k] === true;
export const cuantasOf = () => TODAS.filter(r => reglaOf(r.k)).length;
export const fichaRegla = k => TODAS.find(r => r.k === k) || null;

export const reglasDe = lugar => TODAS.filter(r => r.en && r.en.includes(lugar) && reglaOf(r.k));   // las encendidas que tienen herramientas en ese sitio
const SITIO = { pj: 'la ficha del personaje, «Reglas varias»', alianza: 'la ficha de la alianza, «Señorío»', master: 'la pantalla del máster, «Nuevas reglas»' };
const sitios = r => (r.en ? 'Sale en ' + r.en.map(x => SITIO[x]).join(' y en ') + '. ' : '');

/* el apartado de «Opciones»: escribe(patch, msg) es writeEstado (seasons.js); puede: si se puede guardar; cambio(): al guardar.
   Cada clasificación se despliega y se pliega, y este navegador recuerda las que están abiertas (de entrada, todas plegadas) */
const ABIERTOS = KEYP + 'reglas-of-abiertas';
const abiertos = () => { try { return new Set(JSON.parse(load(ABIERTOS) || '[]')); } catch (e) { return new Set(); } };
export function reglasOfSec(escribe, puede, cambio) {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-of-h' }, [h('h2', { class: 'm-h', id: 'm-of-h', text: 'Nuevas reglas oficiales' }),
    h('p', { class: 'doc-blurb', text: 'Reglas opcionales que añaden los suplementos oficiales de Ars Magica, clasificadas por temas. Las que enciendas valen para toda la saga; apagadas, la web sigue el libro básico.' })]);
  const guarda = async (cambia, msg) => {
    const ok = await escribe(() => { const o = Object.assign({}, reglasOf()); cambia(o); return { reglasOf: o }; }, msg);
    if (ok && cambio) cambio();
    return ok;
  };
  REGLAS_OF.forEach((L, i) => {
    const cajas = {}, pintan = [], hid = 'm-of-l' + i;
    const pinta = () => pintan.forEach(f => f());
    /* los dos botones de encender y apagar de una lista de reglas, con cuántas hay encendidas */
    const bloque = (reglas, nombre) => {
      const b = (t, on) => h('button', { type: 'button', class: 'btn ghost', disabled: puede ? null : true, 'aria-label': t + ': ' + nombre, onclick: async () => {
        si.disabled = no.disabled = true;
        await guarda(o => reglas.forEach(r => { if (on) o[r.k] = true; else delete o[r.k]; }), nombre + ': ' + (on ? 'todas sus reglas encendidas' : 'todas sus reglas apagadas'));
        pinta();
      } }, t);
      const si = b('Encender todas', true), no = b('Apagar todas', false);
      pintan.push(() => { if (!puede) return; const n = reglas.filter(r => reglaOf(r.k)).length; si.disabled = n === reglas.length; no.disabled = !n; });
      return [si, no];
    };
    const regla = r => {
      const id = 'of-' + r.k, cb = cajas[r.k] = h('input', { type: 'checkbox', id: id, disabled: puede ? null : true });
      cb.addEventListener('change', async () => {
        const on = cb.checked;
        cb.disabled = true;
        await guarda(o => { if (on) o[r.k] = true; else delete o[r.k]; }, (on ? 'Regla encendida: ' : 'Regla apagada: ') + r.n);
        cb.disabled = !puede;
        pinta();
      });
      return h('div', { class: 'hb-rule', role: 'listitem' }, [h('label', { class: 'chk', for: id }, [cb, h('b', { text: r.n })]), h('p', { class: 'hb-desc', text: r.desc }),
        h('small', { class: 'xt' }, [sitios(r) + L.libro + ', p. ' + r.pag + '. ', h('a', { href: '#' + L.url + '--' + r.sec, 'aria-label': 'Leer la regla: ' + r.n, text: 'Leer la regla' })])]);
    };
    const cuenta = (reglas, el) => pintan.push(() => { const n = reglas.filter(r => reglaOf(r.k)).length; el.textContent = n ? n + ' de ' + reglas.length + (n === 1 ? ' encendida' : ' encendidas') : reglas.length + (reglas.length === 1 ? ' regla, apagada' : ' reglas, todas apagadas'); el.classList.toggle('on', !!n); });
    const ya = abiertos(), dets = L.grupos.map(g => {
      const n = h('small', { class: 'of-n', 'aria-live': 'polite' }), clave = L.url + ':' + g.k;
      cuenta(g.reglas, n);
      const d = h('details', { class: 'of-grupo', open: ya.has(clave) ? true : null }, [h('summary', null, [h('b', { text: g.n }), n]),
        h('div', { class: 'of-dentro' }, [g.donde ? h('p', { class: 'fh', text: g.donde }) : null, h('div', { class: 'actions of-bs' }, bloque(g.reglas, g.n)), h('div', { class: 'hb-list', role: 'list' }, g.reglas.map(regla))])]);
      d.addEventListener('toggle', () => { const s = abiertos(); if (d.open) s.add(clave); else s.delete(clave); store(ABIERTOS, JSON.stringify([...s])); plegar(); });
      return d;
    });
    const todos = h('button', { type: 'button', class: 'm-fold-btn', onclick: () => { const abre = dets.some(d => !d.open); dets.forEach(d => { d.open = abre; }); } });
    const plegar = () => { const abre = dets.some(d => !d.open); todos.textContent = abre ? 'Desplegar todo' : 'Contraer todo'; todos.setAttribute('aria-expanded', String(!abre)); };
    plegar();
    const total = h('small', { class: 'xt', 'aria-live': 'polite' });
    cuenta(L.reglas, total);
    pintan.push(() => L.reglas.forEach(r => { cajas[r.k].checked = reglaOf(r.k); }));
    sec.appendChild(h('section', { class: 'of-libro', 'aria-labelledby': hid }, [h('h3', { class: 'm-sub', id: hid, text: L.libro + ' (' + L.es + ')' }),
      h('div', { class: 'actions of-bs' }, bloque(L.reglas, L.libro).concat([total, todos])), h('div', { class: 'of-grupos' }, dets)]));
    pinta();
  });
  if (!puede) sec.appendChild(h('p', { class: 'note', text: 'Sin permiso para guardar: no se pueden cambiar.' }));
  return sec;
}
