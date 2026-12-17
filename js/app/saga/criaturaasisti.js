/* La creación paso a paso de una criatura infernal con las reglas de «Realms of Power: The Infernal»: un demonio o un fantasma infernal
   (cap. IV) o una bestia corrupta (cap. VIII), en cinco pasos: Concepto, Características, Rasgos y Virtudes, Poderes y Toques finales.
   La ventana, la comprobación y los controles los pone criaturaasist.js (ctx); las reglas y sus textos están en criaturareglai.js, y el
   selector de Virtudes y Defectos del compendio (demonios y fantasmas), en criaturaelige.js. */
import { apaga, ARTS, ARTS_F, h } from '../base.js';
import { CHARS } from './state.js';
import { field, sel, toast } from './core.js';
import { sgn } from './rules.js';
import { ARMAS_NOMBRES, ataqueNatural, EJEMPLOS_TAMANO } from './bestiarioregla.js';
import { heridasTxt } from './criaturas.js';
import { AYUDA_HAB, AYUDA_HZ, AYUDA_VD, bloqueHab, bloqueVD, botonesPoderHz, cabeceraPoder, comoPj, conNombres, cuadroReglas, descFicha, efectosHab, fichaPoder, filaPoder, numeroP, puntosLista, lineaDato, lineaPuntos, lineaVD } from './criaturaelige.js';
import * as I from './criaturareglai.js';

const ABR = { Inteligencia: 'Int', Percepción: 'Per', Presencia: 'Pre', Comunicación: 'Com', Fuerza: 'Fue', Vitalidad: 'Vit', Destreza: 'Des', Rapidez: 'Rap' };
const nota = t => h('p', { class: 'fh', text: t });
const parrafos = t => String(t || '').split('\n').filter(Boolean).map(p => h('p', { class: 'fh', text: p }));
const copia = o => JSON.parse(JSON.stringify(o));
const nv = v => (isFinite(Number(v)) && v !== '' && v != null ? Number(v) : 0);
const limpio = v => String(v == null ? '' : v).trim();
const mini = (cab, filas, titulo) => h('div', { class: 'tw' }, h('table', { class: 'mini' }, [titulo ? h('caption', { text: titulo }) : null,
  h('thead', null, h('tr', null, cab.map(t => h('th', { scope: 'col', text: t })))), h('tbody', null, filas.map(f => h('tr', null, f.map((x, i) => h(i ? 'td' : 'th', i ? { text: String(x) } : { scope: 'row', text: String(x) })))))].filter(Boolean)));
const dato = v => (v == null ? 'n/a' : sgn(v));
const pen = v => (v < 0 ? '−' + Math.abs(v) : String(v));
const puntos = c => c + (c === 1 ? ' punto' : ' puntos');
const FUENTE_I = 'Reglas de «Realms of Power: The Infernal», cap. IV «The Infernal Legions» y cap. VIII «Corrupted Beasts» (Atlas Games), licencia CC BY-SA 4.0; traducidas y resumidas aquí.';
const VALOR_N = d => (d.d === 'G' ? 'gratuito' : (d.d === 'V' ? 'Virtud' : 'Defecto') + (d.v === 3 ? ' Mayor' : ' Menor'));

export function reinoI(ctx) {
  const { cr, vivo, marca, numero, texto, area, lab, bloque, lista, casilla, filas, sig, refresca, sucio, registra, show } = ctx;
  if (!cr.debil || typeof cr.debil !== 'object') cr.debil = { k: '', o: '' };
  /* para sus Habilidades, las Virtudes y Defectos de su orden cuentan como los suyos (Maña con Embaucar); una bestia corrupta, ninguno */
  const conOrden = c => Object.assign({}, c, { vd: c.clase === 'bestia' ? [] : I.ordenDe(c.orden).vd.map(([nombre, t]) => ({ n: nombre, t: t })).concat(c.vd || []) });
  const fxHab = c => efectosHab(conOrden(c));
  const calcula = c => I.calculaI(conNombres(c), CHARS, fxHab(c));
  const bestia = () => cr.clase === 'bestia', fantasma = () => cr.clase === 'fantasma';
  const abr = k => (k === 'Inteligencia' && bestia() ? 'Ast' : ABR[k]);
  const pista = (t, l) => h('details', null, [h('summary', null, t)].concat(parrafos(l)));
  const rangoTxt = (o, r) => (r[0] ? r[1] + ' (+' + r[2] + ' de Poder, Reputación ' + r[3] + '): ' + I.frecuencia(o, r[0]) : r[1]);
  const formaSel = (get, set, label, rehace) => lista([['', 'Forma…']].concat(ARTS_F.map(f => [f, f])), get, set, label, rehace);

  /* las estadísticas del animal que ya está en la ficha (una plantilla del Bestiario), para una bestia corrupta; si la ficha no la hizo
     ya una de estas creaciones, también lo demás del animal (sus Virtudes, Defectos y Cualidades, Rasgos, Ferocidad, Aguante, Fatiga y aspecto) */
  const tomarFicha = () => {
    const p = ctx.pista || {};
    if (!(p.car && CHARS.some(k => nv(p.car[k]))) && !(p.habilidades || []).length) return nota('Si empiezas la criatura desde una plantilla del Bestiario (el animal) y luego abres esta creación, aquí puedes traerte sus estadísticas de un clic.');
    const arma = a => { const x = limpio(a.n).toLowerCase(); return ARMAS_NOMBRES.find(w => w.toLowerCase() === x) || ARMAS_NOMBRES.filter(w => x.startsWith(w.toLowerCase())).sort((u, v) => v.length - u.length)[0]; };
    return h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => {
      CHARS.forEach(k => { cr.car[k] = Math.trunc(nv((p.car || {})[k])); });
      cr.tam = Math.trunc(nv(p.tam));
      cr.hab = (p.habilidades || []).filter(x => limpio(x.n)).map(x => ({ n: limpio(x.n), v: Math.trunc(nv(x.v)), esp: limpio(x.esp) }));
      cr.armas = [...new Set((p.ataques || []).map(arma).filter(Boolean))];
      if (!limpio(cr.especie) && limpio(p.nombre)) cr.especie = limpio(p.nombre);
      const mas = [];
      if (!p.reglas) {
        if (limpio(p.cualidades) && !limpio(cr.delAnimal)) { cr.delAnimal = limpio(p.cualidades); mas.push('Virtudes y Defectos'); }
        const rs = I.rasgosDe(p.rasgos);
        if (rs.length && !cr.rasgos.some(r => limpio(r.n))) { cr.rasgos = rs; mas.push('Rasgos'); }
        if (limpio(p.ferocidad) && !limpio(cr.ferozB)) { cr.ferozB = limpio(p.ferocidad); mas.push('Ferocidad'); }
        const extra = Math.trunc(nv(p.aguante)) - cr.car.Vitalidad;
        if (limpio(p.aguante) !== '' && extra > 0 && !nv(cr.aguanteExtra)) { cr.aguanteExtra = extra; mas.push('Aguante'); }
        if (limpio(p.fatiga) && !limpio(cr.fatigaB)) { cr.fatigaB = limpio(p.fatiga); mas.push('Fatiga'); }
        if (limpio(p.apariencia) && !limpio(cr.apariencia)) { cr.apariencia = limpio(p.apariencia); mas.push('aspecto'); }
      }
      const todo = ['Características', 'Tamaño', 'Habilidades'].concat(cr.armas.length ? ['armas naturales'] : [], mas);
      sucio(); show('concepto'); toast('Traído de la ficha: ' + todo.slice(0, -1).join(', ') + ' y ' + todo[todo.length - 1] + '.');
    } }, 'Traer las estadísticas de la ficha' + (limpio(p.nombre) ? ' («' + limpio(p.nombre) + '»)' : ''))]);
  };

  /* ---------------------------------------------------------------- 1. Concepto */
  function pConcepto() {
    const clase = I.CLASES_I.find(x => x[0] === cr.clase) || I.CLASES_I[0], orden = I.ordenDe(cr.orden);
    const kids = [field('Nombre', texto(() => cr.nombre, v => { cr.nombre = v; }, bestia() ? 'El perro de dos cabezas, el corcel negro…' : 'Bartolomé, el Tentador de las vírgenes…'), null, 'req'),
      field('En una frase', texto(() => cr.concepto, v => { cr.concepto = v; }, 'Qué hace en la tierra y a quién corrompe')),
      bloque('Qué es', [lista(I.CLASES_I.map(x => [x[0], x[1]]), () => cr.clase, v => {
          // la Forma más corriente de cada clase en el libro: Animal en las bestias corruptas, Mentem en los fantasmas (Corpus, en muchos demonios)
          const antes = { bestia: 'Animal', fantasma: 'Mentem' }[cr.clase] || 'Corpus';
          cr.clase = v;
          if (!cr.forma || cr.forma === antes) cr.forma = { bestia: 'Animal', fantasma: 'Mentem' }[v] || 'Corpus';
        }, 'Qué es', true), ...parrafos(clase[2]),
        bestia() ? null : nota('Estas reglas son para el narrador: el libro no está pensado para llevar demonios como personajes de jugador.')])];
    if (!bestia()) {
      kids.push(bloque('Orden', [lista(I.ORDENES_I.map(o => [o.k, o.n + ' (Poder hasta ' + o.max + ')']), () => cr.orden, v => { cr.orden = v; }, 'Orden', true), ...parrafos(orden.t),
        nota('De toda la orden: Rasgos ' + orden.rasgos.map(r => r[0] + ' ' + sgn(r[1])).join(', ') + (orden.vd.length ? '; ' + orden.vd.map(x => x[0]).join(', ') : '') + '; poderes: ' +
          (orden.pod.length ? orden.pod.map(k => (k === 'imitar' ? 'Imitar la obra de los magos (uno o más)' : I.PODERES_I[k].n)).join(', ') : 'ninguno propio') + '.')]));
      kids.push(bloque('Rango', [lista(I.RANGOS_I.map(r => [r[0], rangoTxt(orden, r)]), () => cr.rango, v => { cr.rango = v; }, 'Rango'),
        nota('Algunos demonios son maestros, señores, duques o príncipes de su orden: cada rango suma Poder Infernal al de la orden y equivale a una Reputación infernal. Los rangos altos abundan más en las órdenes poderosas: es rarísimo un demonio de poco Poder que sea príncipe del Infierno.'),
        h('details', null, [h('summary', null, 'Rangos en cada orden'), mini(['Orden', 'Poder', 'Maestro', 'Señor', 'Duque', 'Príncipe'], I.ORDENES_I.map(o => [o.n, '5–' + o.max].concat(I.RANGOS_I.slice(1).map(r => I.frecuencia(o, r[0])))))])]));
      kids.push(bloque('Poder Infernal', [lab('El de su orden', numero(() => cr.poderBase, v => { cr.poderBase = v; }, 'Poder Infernal de su orden', 4.5, { min: '1', max: String(orden.max) })),
        vivo(K => [h('b', { text: 'Poder Infernal ' + K.poder }), ' = ' + Math.max(0, K.base) + ' de la orden' + (K.rango[2] ? ' + ' + K.rango[2] + ' de ' + K.rango[1].toLowerCase() : '') + '. ' + orden.n + ': de 5 a ' + orden.max + ' sin contar el rango (todo demonio tiene al menos 1). Da una Resistencia Mágica igual y tantos Puntos de Poder; Jerarquía ' + K.jerarquia + '.'])]));
    } else {
      kids.push(bloque('El animal', [texto(() => cr.especie, v => { cr.especie = v; }, 'Perro, caballo, cuervo…', 18),
        nota('Se parte de las estadísticas del animal mundano (el Bestiario, o las reglas de animales de «Casas de Hermes: Cultos Mistéricos»): Características, Tamaño, Habilidades, armas naturales y sus Virtudes y Defectos.'), tomarFicha()]));
    }
    kids.push(bloque('Forma de su Poder', [formaSel(() => cr.forma, v => { cr.forma = v; }, 'Forma del Poder'),
      nota(bestia() ? 'La de su naturaleza (normalmente Animal): la de su vis y la que cuenta para protegerse de ella.' : 'La que va junto a su Poder Infernal: con ella se le puede proteger (Protección contra los demonios de esa Forma, además de la de Rego Vim contra todos) y, en forma física, afectar con magia de esa Forma.')]));
    kids.push(sig('car'));
    return h('div', null, kids.filter(Boolean));
  }

  /* ---------------------------------------------------------------- 2. Características */
  function pCar() {
    const tamano = (t) => bloque('Tamaño', [numero(() => cr.tam, v => { cr.tam = v; }, 'Tamaño', 4.5), nota(t + ' Ejemplos: ' + EJEMPLOS_TAMANO.map(x => x[0] + ' ' + String(x[1]).toLowerCase()).join(', ') + '.')]);
    if (bestia()) return h('div', null, [
      bloque('Características del animal (con Astucia)', [h('div', { class: 'fld-row' }, CHARS.map(k => (k === 'Presencia' ? lab('Pre', h('b', { text: '−6' })) : lab(abr(k), numero(() => cr.car[k] || 0, v => { cr.car[k] = v; }, k, 4, { min: '-15', max: '15' }))))),
        nota('Las del animal mundano. La corrupción le deja la Presencia en −6, pero cuenta como +6 cuando intenta asustar o intimidar.')]),
      tamano('El del animal (ya cuenta en sus Características).'), sig('rasgos')]);
    const fan = fantasma();
    return h('div', null, [
      fan ? nota('Un fantasma infernal no tiene Coagulación ni cuerpo: no tiene Características físicas, Tamaño, Aguante, Fatiga ni heridas.')
        : bloque('Características físicas (tantos puntos como su Poder Infernal)', [
          h('div', { class: 'fld-row' }, I.FISICAS.map(k => lab(ABR[k], numero(() => cr.car[k] || 0, v => { cr.car[k] = v; }, k, 4, { min: '-15', max: '20' })))),
          lab('Puntos de más', numero(() => cr.extraFis, v => { cr.extraFis = v; }, 'Puntos de más para las físicas', 4, { min: '0' })),
          vivo(K => 'Gastados ' + K.ptsFis + ' de ' + K.presFis + '. Ninguna baja de (Poder / 5) − 10 = ' + sgn(K.minimo) + '; no hay máximo.'),
          nota('Los demonios están atados a su intelecto y suelen tener las físicas más altas que las mentales, tanto más cuanto más poderosos. Cuestan como en el libro básico (+1 = 1, +2 = 3, +3 = 6) y por encima de +3 con la tabla de avance de las Artes; las negativas dan esos mismos puntos. No hace falta ninguna Virtud ni Defecto para pasar de ±5.'),
          mini(['Puntuación', 'Puntos'], [['±1, ±2, ±3', '1, 3, 6']].concat(I.TABLA_CAR_I.map(([v, p]) => ['±' + v, p])), 'Coste de una Característica')]),
      bloque('Características mentales (hasta 7 puntos)', [
        h('div', { class: 'fld-row' }, I.MENTALES.map(k => lab(ABR[k], numero(() => cr.car[k] || 0, v => { cr.car[k] = v; }, k, 4, { min: '-5', max: '5' })))),
        lab('Puntos de más (los demonios muy poderosos tienen más de 7; los de Mejores Características se suman solos)', numero(() => cr.extraMen, v => { cr.extraMen = v; }, 'Puntos de más para las mentales', 4, { min: '0' })),
        vivo(K => 'Gastados ' + K.ptsMen + ' de hasta ' + K.presMen + ', como en el libro básico (entre −3 y +3).')]),
      fan ? null : tamano('El de su cuerpo, que no va con su poder sino con su papel al corromper o atormentar (0 es un humano adulto); no cambia sus Características.'),
      sig('rasgos')].filter(Boolean));
  }

  /* ---------------------------------------------------------------- 3. Rasgos y Virtudes */
  function pRasgos() {
    const [rCuerpo, rMas] = filas(cr.rasgos, { n: '', v: 3 }, [['n', bestia() ? 'Hambriento, Vigilante…' : 'Avaricioso, Envidioso…', 't', 14], ['v', 'Valor', 'n', 4]]);
    if (bestia()) {
      const elegidas = h('div');
      const dibElegidas = () => {
        const l = cr.bvf.map((x, i) => {
          const d = I.VF_BESTIA_I.find(y => y.k === x.k);
          if (!d) return null;
          return h('div', { class: 'rep-row' }, [h('span', { text: x.k + ' (' + VALOR_N(d) + ')' }), d.op ? texto(() => x.o, v => { x.o = v; }, d.op, 18) : null,
            h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + x.k, onclick: () => { cr.bvf.splice(i, 1); sucio(); dibElegidas(); refresca(); } }, '×')].filter(Boolean));
        }).filter(Boolean);
        elegidas.replaceChildren(...(l.length ? l : [nota('Todavía ninguna: elígelas abajo (al menos una Virtud, para equilibrar Bestia Corrupta).')]));
      };
      dibElegidas();
      const catalogo = h('details', { class: 'cr-card', open: true }, [h('summary', null, [h('b', { text: 'Virtudes y Defectos de las bestias corruptas (solo de esta lista)' })]),
        ...I.VF_BESTIA_I.map(d => {
          const add = h('button', { type: 'button', class: 'btn ghost' }, 'Añadir');
          add.addEventListener('click', () => { cr.bvf.push({ k: d.k, o: '' }); sucio(); dibElegidas(); refresca(); });
          registra(() => { apaga(add, !d.rep && cr.bvf.some(x => x.k === d.k) ? 'Ya la tiene y no se puede repetir.' : ''); });
          return h('details', null, [h('summary', null, d.k + ' (' + VALOR_N(d) + ')'), nota(d.t), h('div', { class: 'actions' }, [add])]);
        }),
        pista('Las debilidades de los demonios (para Debilidad demoníaca)', I.DEBILIDADES_I.filter(d => d[0] !== 'orden' && d[0] !== 'compulsion').map(d => d[1] + ': ' + d[3]).join('\n'))]);
      return h('div', null, [
        bloque('Bestia Corrupta (Defecto Menor obligatorio)', [nota(I.BESTIA_TXT)]),
        bloque('Rasgo pecaminoso (+6)', [texto(() => cr.pecadoB, v => { cr.pecadoB = v; }, 'Violento, Glotón, Lujurioso…', 18)]),
        bloque('Otros Rasgos de Personalidad', [rCuerpo, rMas]),
        bloque('Virtudes y Defectos de la corrupción', [elegidas, vivo(K => [h('b', { text: 'Virtudes: ' + puntos(K.pv) + ' · Defectos: ' + puntos(K.pd) }), ' (con Bestia Corrupta). Tienen que valer lo mismo: Bestia Corrupta se equilibra con una Virtud, y una bestia corrompida hace mucho o nacida así puede coger más Defectos para tener más Virtudes.'])]),
        catalogo,
        bloque('Lo que ya tenía el animal', [area(() => cr.delAnimal, v => { cr.delAnimal = v; }, 'Virtudes y Defectos: Vigoroso, Oído Fino…; Cualidades: Depredador…'),
          lab('Ferocidad del animal: cuándo (si la tiene)', texto(() => cr.ferozB, v => { cr.ferozB = v; }, 'cuando está hambriento…', 18)),
          nota('Sus Virtudes, Defectos y Cualidades de animal mundano, aparte de la corrupción y sin equilibrar con ella. Con Ferocidad (la suya o la de la corrupción) tiene Confianza 1 (3), solo para esas situaciones.')]),
        sig('poderes')]);
    }
    const orden = I.ordenDe(cr.orden);
    const [repCuerpo, repMas] = filas(cr.reps, { n: '', v: 1 }, [['n', 'Tentador de vírgenes, Heraldo de un príncipe…', 't', 20], ['v', 'Valor', 'n', 4]]);
    return h('div', null, [
      bloque('Rasgos de Personalidad', [nota('De su orden: ' + orden.rasgos.map(r => r[0] + ' ' + sgn(r[1])).join(', ') + '.'), rCuerpo, rMas,
        nota('Todo demonio tiene al menos un Rasgo del pecado que representa: genérico («Soberbia») o concreto («Envidia del pelo ajeno»); los poderosos, más generales. Ninguno muestra por voluntad propia un Rasgo virtuoso (fe, esperanza, caridad, prudencia, templanza, fortaleza ni justicia): falla las tiradas de Personalidad que le harían obrar con virtud, salvo que gaste un Punto de Confianza para simularla.')]),
      bloque('Rasgo de Obsesión', [texto(() => cr.obsesion, v => { cr.obsesion = v; }, 'Avaricia, Ira, Sensible a las burlas…', 20), nota('El pecado concreto que impone a los mortales con el poder Obsesión.')]),
      bloque('Confianza', [lab('Puntuación de Confianza', numero(() => cr.conf, v => { cr.conf = v; }, 'Puntuación de Confianza', 4, { min: '0', max: '9' })),
        vivo(K => (K.confianza ? 'Confianza ' + K.confianza + ' (tres Puntos por cada punto de Puntuación).' : 'Sin Confianza.') + ' La Confianza es su libre albedrío: dejar a un lado sus impulsos y obrar con razón. No todos la tienen (sin ella no pueden ir contra sus pasiones); en los demonios del libro va de 1 (3) a 3 (9).')]),
      bloque('Reputaciones infernales', [repCuerpo, repMas,
        vivo(K => 'Jerarquía ' + K.jerarquia + ': su Reputación infernal más alta, contando la equivalente a su rango' + (K.rango[3] ? ' (' + K.rango[1].toLowerCase() + ', ' + K.rango[3] + ')' : '') + '; cuenta al invocarlo. Su Reputación puede no corresponder a su poder: mienten, y las Reputaciones cambian a otro ritmo que el poder.')]),
      bloque('Virtudes y Defectos', [nota(orden.vd.length ? 'De su orden: ' + orden.vd.map(x => x[0]).join(', ') + '.' : 'Su orden no le da ninguno.'), nota(AYUDA_VD),
        ...bloqueVD({ lista: cr.vd, cambio: marca, pj: () => comoPj(cr), balance: balanceVD, con: orden.vd.length ? ' con las de su orden' : '', reglas: reglasVD }),
        nota('Los del compendio que le vayan (Inmunidad Mayor, Mirada penetrante, Duro…), sin equilibrar. Lo que hagan se apunta en su sitio.')]),
      sig('poderes')]);
  }

  /* el contador de la pestaña de Virtudes y Defectos: los puntos de todas, con las de su orden, sin equilibrar */
  const balanceVD = () => Object.assign(puntosLista(ctx.K().lista), { cap: null, st: 'ok',
    msg: 'No tienen que equilibrarse: ' + (fantasma() ? 'los fantasmas infernales' : 'los demonios') + ' no son personajes de jugador.' });
  /* las reglas de la pestaña: las de «Realms of Power: The Infernal», cap. IV */
  const reglasVD = () => cuadroReglas([
    ['demonio', 'Demonios', ['Los de su orden, que ya cuentan.', 'Los del compendio que le vayan (Inmunidad Mayor, Mirada penetrante, Duro…), sin equilibrar.']],
    ['fantasma', 'Fantasmas infernales', ['Los de su orden, que ya cuentan.', 'Los del compendio que le vayan, sin equilibrar.', 'No tiene cuerpo: ni Características físicas, Tamaño, Aguante, Fatiga ni heridas.']]],
    fantasma() ? 'fantasma' : 'demonio',
    'Estas reglas son para el narrador: el libro no está pensado para llevar demonios como personajes de jugador, así que no equilibran sus Virtudes y Defectos. Lo que hagan se apunta en su sitio.');

  /* ---------------------------------------------------------------- 4. Poderes (y la debilidad) */
  function pPoderes() {
    if (bestia()) return pPoderesBestia();
    const K0 = calcula(cr), orden = I.ordenDe(cr.orden), fan = fantasma();
    const fijos = K0.poderes.filter(p => p.fijo).map(p => h('details', { class: 'cr-card' }, [h('summary', null, [h('b', { text: p.n }), ' · ' + (p.costeTxt || puntos(p.coste)) + ', Ini ' + (p.ini == null ? 'constante' : sgn(p.ini)) + (p.forma ? ', ' + p.forma : '') + ' · Penetración ' + pen(p.pen)]), ...parrafos(p.desc)]));
    const opciones = [];
    if (!fan && orden.k !== 'vasos') opciones.push(lab('Forma de su Coagulación', lista(ARTS_F.map(f => [f, f]), () => cr.coagForma || 'Corpus', v => { cr.coagForma = v; }, 'Forma de la Coagulación', true)));
    opciones.push(casilla('Posesión (la tienen muchos demonios, no todos)', () => cr.posesion, v => { cr.posesion = v; }, true));
    if (orden.k === 'embaucadores') opciones.push(h('div', { class: 'fld-row', style: 'flex-wrap:wrap' }, I.IMITAR_I.map(x => h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: cr.imitar.includes(x[0]), onchange: ev => { cr.imitar = cr.imitar.filter(y => y !== x[0]); if (ev.target.checked) cr.imitar.push(x[0]); sucio(); show('poderes'); } }), ' ' + x[1] + ' (' + x[0] + ')']))));
    if (orden.k === 'aereas') opciones.push(lab('Forma de su Dominio de los elementos', lista([['', 'Elige…']].concat(I.ELEMENTOS_I.map(f => [f, f])), () => cr.elemento, v => { cr.elemento = v; }, 'Forma del Dominio de los elementos', true)));
    const deb = I.debilidadDe(cr.debil.k);
    const nuevoP = () => ({ n: '', coste: 1, ini: 0, tec: '', forma: '', nivel: 0, alc: '', dur: '', obj: '', desc: '' });
    const pCuerpo = h('div');
    const dibP = () => pCuerpo.replaceChildren(...(cr.poderes.length ? [cabeceraPoder('Coste', 'Iniciativa')] : []), ...cr.poderes.map((x, i) => filaPoder(x, {
      cambia: marca, quita: () => { cr.poderes.splice(i, 1); sucio(); dibP(); refresca(); },
      chico: ['Coste', numeroP(() => x.coste, v => { x.coste = v; }, 'Coste', marca)], ancho: ['Iniciativa', numeroP(() => x.ini, v => { x.ini = v; }, 'Iniciativa', marca)],
      calc: vivo(K => (limpio(x.n) ? 'Penetración ' + pen(K.poder - 5 * Math.max(0, Math.trunc(nv(x.coste))) + K.penetracion) + '.' : '')) })));
    dibP();
    const pMas = h('button', { type: 'button', class: 'lnk', onclick: () => { cr.poderes.push(nuevoP()); sucio(); dibP(); refresca(); } }, '+ Añadir un poder');
    return h('div', null, [
      bloque('Los poderes de todos los demonios y los de su orden' + (fan ? ' (sin los que piden cuerpo)' : ''), [...fijos, ...opciones,
        fan ? nota('Un fantasma infernal no tiene Coagulación ni los poderes de su orden que necesitan un cuerpo.') : null]),
      bloque('Debilidad (una, además de las de todos los demonios)', [lista([['', 'Elige su debilidad…']].concat(I.DEBILIDADES_I.map(d => [d[0], d[1]])), () => cr.debil.k, v => { cr.debil.k = v; }, 'Debilidad', true),
        deb && deb[2] ? texto(() => cr.debil.o, v => { cr.debil.o = v; }, deb[2], 26) : null, deb ? nota(deb[3]) : null,
        nota('Quien tenga Conocimiento Infernal y haya estudiado algo sobre este demonio puede saber su debilidad con Inteligencia + Conocimiento Infernal contra 9 + Poder / 5 (−3 si es de una familia, que comparten debilidad).'),
        pista('Las debilidades de todos los demonios', I.DEBIL_TODOS)]),
      bloque('Otros poderes', [pCuerpo, pMas,
        botonesPoderHz({ lista: cr.poderes, cambia: () => { sucio(); dibP(); refresca(); }, aMano: () => { cr.poderes.push(nuevoP()); sucio(); dibP(); refresca(); },
          // como Imitar la obra de los magos: 1 punto por magnitud
          aPoder: hz => ({ coste: Math.ceil(Math.max(0, Number(hz.nivel) || 0) / 5), ini: I.PODERES_I.imitar.ini }) }),
        nota(AYUDA_HZ + ' Un poder hecho así empieza costando 1 punto por magnitud, con Iniciativa ' + sgn(I.PODERES_I.imitar.ini) + ', como Imitar la obra de los magos: cámbialo si el narrador decide otra cosa.'),
        nota('El libro no da una fórmula para el coste y la Iniciativa de los poderes propios de cada demonio: los pone el narrador. Como referencia, los que imitan hechizos cuestan 1 punto por magnitud (Imitar la obra de los magos, Dominio de los elementos), y los demonios del libro tienen poderes de 0 a 10 puntos. Penetración = Poder − 5 × coste + Penetración.')]),
      sig('final')]);
  }
  function pPoderesBestia() {
    const caja = h('div');
    // un poder nuevo: Mayor mientras queden Virtudes de Poder Infernal Mayor sin poder
    const nuevoB = () => { const K = ctx.K(); return { n: '', tipo: K.mayores > K.poderes.filter(p => p.tipo === 'mayor').length ? 'mayor' : 'menor', nivel: 5, coste: 0, tec: '', forma: '', alc: '', dur: '', obj: '', desc: '' }; };
    const dib = () => {
      caja.replaceChildren(...(cr.bpod.length ? [cabeceraPoder('Coste', 'Tipo')] : [nota('Todavía ningún poder.')]), ...cr.bpod.map((p, i) => filaPoder(p, {
        cambia: marca, quita: () => { cr.bpod.splice(i, 1); sucio(); dib(); refresca(); },
        chico: ['Coste', p.tipo === 'menor' ? numeroP(() => p.coste, v => { p.coste = v; }, 'Coste (0 a 2)', marca) : h('span', { text: 'magnitud' })],
        ancho: ['Tipo', sel([['mayor', 'Poder Infernal Mayor'], ['menor', 'Poder Infernal Menor']], p.tipo === 'menor' ? 'menor' : 'mayor', v => { p.tipo = v; sucio(); dib(); refresca(); }, { 'aria-label': 'Tipo de poder' })],
        calc: vivo(K => {
          const r = K.poderes[i];
          if (!r) return '';
          return 'Nivel ' + r.nivel + ' (magnitud ' + r.mag + ') · coste ' + r.coste + ' · Iniciativa ' + sgn(r.ini) + (r.tipo === 'mayor' ? ' (Rapidez + magnitud) · Penetración ' + pen(r.pen) : ' (su magnitud) · sin Penetración') + '.';
        }) })));
    };
    dib();
    // sin la Cualidad (o la Virtud) que da poderes no sale nada de los poderes, salvo los que ya tenga (para quitarlos)
    const conPoder = z => { const f = () => { z.hidden = !(cr.bpod.length || !ctx.K() || ctx.K().mayores + ctx.K().menores > 0); }; registra(f); return z; };
    return h('div', null, [
      vivo(K => [h('b', { text: 'Poder Infernal ' + K.poder }), ' = 5 (Bestia Corrupta) + 5 por cada Poder Infernal Mayor (' + K.mayores + ') + 2 por cada Menor (' + K.menores + '). Un poder por cada una de esas Virtudes: los Mayores hasta nivel ' + (K.poder + 10) + ' y los Menores hasta ' + K.poder + '.']),
      conPoder(h('div', null, [
      caja,
      h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { cr.bpod.push(Object.assign(nuevoB(), { nivel: 5 })); sucio(); dib(); refresca(); } }, 'Añadir un poder')]),
      botonesPoderHz({ lista: cr.bpod, cambia: () => { sucio(); dib(); refresca(); }, aMano: () => { cr.bpod.push(Object.assign(nuevoB(), { nivel: 5 })); sucio(); dib(); refresca(); },
        cap: () => ctx.K().poder + 10, aPoder: () => nuevoB() }),
      nota(AYUDA_HZ + ' Los Mayores llegan hasta nivel Poder Infernal + 10, y los Menores hasta su Poder Infernal.'),
      nota('Mayor: para poderes que tienen que superar una Resistencia Mágica; suele costar su magnitud y tener Iniciativa Rapidez + magnitud. Menor: constante o activado, sin Penetración; cuesta de 0 a 2 y tiene Iniciativa igual a su magnitud; si es constante o pide concentración, ajusta su nivel. El nivel sale de las guías de los maleficios (cap. X; en Ayudas de juego, «Guías de maleficios»).'),
      ])),
      sig('final')]);
  }

  /* ---------------------------------------------------------------- 5. Toques finales */
  const ataquesDe = K => {
    if (K.fantasma) return [];
    const pelea = K.habilidades.find(x => /^pelea$/i.test(x.n));
    return cr.armas.map(a => ataqueNatural({ rap: K.car.Rapidez, des: K.car.Destreza, fue: K.car.Fuerza }, pelea ? pelea.v : 0, !!(pelea && pelea.esp && pelea.esp.toLowerCase() === a.toLowerCase()), a)).filter(Boolean);
  };
  function pFinal() {
    const armas = h('div', { class: 'fld-row', style: 'flex-wrap:wrap' }, ARMAS_NOMBRES.map(a => h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: cr.armas.includes(a), onchange: ev => { cr.armas = cr.armas.filter(x => x !== a); if (ev.target.checked) cr.armas.push(a); marca(); } }), ' ' + a])));
    const fan = fantasma();
    const rec = [['Ninguna u otro reino', '24 horas']];
    for (let a = 1; a <= 10; a++) rec.push(['Infernal ' + a, (24 - 2 * a) + ' horas']);
    rec.push(['Divina', 'no recupera nada']);
    return h('div', null, [
      bloque('Habilidades', [nota((bestia() ? 'Las del animal (Atletismo, Atención, Pelea, Cazar…). Pelea da los ataques de sus armas naturales; Penetración se suma a la de sus Poderes Infernales Mayores.'
        : 'El libro no da puntos de experiencia a los demonios: tienen las Habilidades que pidan su papel y su historia (en los del libro, de 1 a 15). Pelea da los ataques de sus armas naturales; Penetración se suma a la de todos sus poderes.') + ' ' + AYUDA_HAB + (bestia() ? '' : ' Las Virtudes de su orden también cuentan.')),
        ...bloqueHab({ lista: cr.hab, cambio: marca, pj: () => comoPj(conOrden(cr)), fx: () => fxHab(cr), libre: true }),
        vivo(K => 'Experiencia en Habilidades: ' + K.xpGasto + ' puntos' + (bestia() ? '.' : ' (el libro no da un máximo).'))]),
      fan ? nota('Sin cuerpo: no tiene combate físico, Aguante, Fatiga ni heridas, y no deja cadáver ni vis.')
        : bloque('Combate', [nota('Armas naturales (con Pelea; las armas que lleve van en el Equipo de la ficha):'), armas,
          lab('Aguante de más (piel dura, un cuerpo de fuego…)', numero(() => cr.aguanteExtra, v => { cr.aguanteExtra = v; }, 'Aguante de más', 4)),
          bestia() ? lab('Niveles de Fatiga del animal', texto(() => cr.fatigaB, v => { cr.fatigaB = v; }, 'OK, 0, −1, −3, −5, Inconsciente', 22)) : null,
          vivo(K => { const l = ataquesDe(K); return l.length ? mini(['Ataque', 'Ini', 'Atq', 'Def', 'Daño'], l.map(a => [a.n, dato(a.ini), dato(a.ata), dato(a.def), dato(a.dan)])) : nota('Sin armas naturales.'); }, 'div'),
          vivo(K => 'Aguante ' + sgn(K.aguante) + ' · Fatiga: ' + K.fatiga + ' · Heridas (Tamaño ' + sgn(K.tam) + '): ' + heridasTxt(K.tam) + '.')]),
      fan ? null : bloque('Vis', [vivo(K => K.vis + (K.vis === 1 ? ' peón' : ' peones') + ' de vis ' + (cr.visArte || cr.forma || '') + (bestia() ? ' (uno por cada 5 de Poder, redondeando hacia arriba).' : ' (uno por cada magnitud de su Poder Infernal), solo si muere en su forma física y deja un cadáver; destruido con Perdo Vim, no deja nada.')),
        h('div', { class: 'fld-row' }, [lab('De qué Arte', lista([['', 'La Forma de su Poder']].concat(ARTS.map(a => [a, a])), () => cr.visArte, v => { cr.visArte = v; }, 'Arte del vis')),
          texto(() => cr.visDonde, v => { cr.visDonde = v; }, bestia() ? 'Dónde está: en las cabezas, en los cascos…' : 'Dónde está: en las alas, en la lengua…', 22)])]),
      bloque('Recuperación del Poder', [nota('Recupera toda su Reserva en un día, a ritmo constante. En un aura Infernal, antes: en 24 − 2 × aura horas; en un aura Divina no recupera nada; en las demás, al ritmo de siempre.'), mini(['Aura', 'Toda la Reserva'], rec)]),
      bestia() ? null : bloque('Nombre verdadero', [texto(() => cr.nombreVerdadero, v => { cr.nombreVerdadero = v; }, 'Si lo sabe el narrador', 24), nota(I.NOMBRE_I)]),
      field('Apariencia', area(() => cr.apariencia, v => { cr.apariencia = v; }, bestia() ? 'Cómo es su deformidad y qué hace' : 'Cómo se muestra, a qué se dedica y qué quiere')),
      nota('Equipo, en la ficha de la criatura.')].filter(Boolean));
  }

  /* ---------------------------------------------------------------- lo creado, en forma de ficha */
  function aFicha() {
    const K = calcula(cr), forma = cr.forma || '', partes = [];
    let poderes;
    if (K.clase === 'bestia') {
      partes.push('Bestia corrupta' + (limpio(cr.especie) ? ' (' + limpio(cr.especie) + ')' : '') + '. Virtudes y Defectos de la corrupción: ' + K.lista.map(x => x.n + (x.d === 'G' ? '' : ' (' + VALOR_N(x) + ')')).join(', ') + '.');
      if (limpio(cr.delAnimal)) partes.push('Del animal: ' + limpio(cr.delAnimal).replace(/\.$/, '') + '.');
      partes.push('Presencia −6, pero cuenta como +6 para asustar o intimidar. No reacciona mal ante El Don.');
      poderes = K.poderes.filter(p => limpio(p.n)).map(p => ({ n: p.n, coste: p.coste, ini: p.ini, forma: p.forma || forma, ...fichaPoder(p, (p.tipo === 'mayor' ? 'Poder Infernal Mayor' : 'Poder Infernal Menor') + ', nivel ' + p.nivel),
        desc: [descFicha(p), (p.tipo === 'mayor' ? 'Poder Infernal Mayor' : 'Poder Infernal Menor, sin Penetración') + ', nivel ' + p.nivel + '.'].filter(Boolean).join(' ') }));
    } else {
      partes.push((K.fantasma ? 'Fantasma infernal' : 'Demonio') + ' de la orden de los ' + K.orden.n + (K.rango[0] ? ', ' + K.rango[1].toLowerCase() + ' de su orden' : '') + '. Jerarquía ' + K.jerarquia + '.');
      if (K.lista.length) partes.push('Virtudes y Defectos: ' + K.lista.map(x => x.n).join(', ') + '.');
      if (K.debil) partes.push('Debilidad: ' + K.debil[1] + (limpio(cr.debil.o) ? ' (' + limpio(cr.debil.o) + ')' : '') + '. ' + K.debil[3]);
      partes.push('Como todos los demonios, le dañan las reliquias y los objetos de culto (Vulnerabilidad), pierde su cuerpo el Sábado Santo y no gasta Poder hasta el Domingo de Pascua; la magia Hermética no ve su Poder Infernal ni atraviesa sus engaños, y es inmune a la magia que le haría obrar contra sus Rasgos.');
      if (K.fantasma) partes.push('Sin cuerpo: no tiene Características físicas, Tamaño, Aguante, Fatiga ni heridas.');
      if (limpio(cr.nombreVerdadero)) partes.push('Nombre verdadero: ' + limpio(cr.nombreVerdadero) + '.');
      poderes = K.poderes.filter(p => limpio(p.n)).map(p => ({ n: p.n, coste: p.coste, ini: p.ini == null ? 0 : p.ini, forma: p.forma || forma, ...fichaPoder(p, p.ini == null ? 'Constante' : ''),
        desc: [(p.costeTxt ? 'Coste: ' + p.costeTxt + '.' : ''), p.ini == null ? 'Constante.' : '', descFicha(p)].filter(Boolean).join(' ') }));
    }
    partes.push('Reinos de Poder: Infernal. ' + K.rec.txt);
    const c = { reino: 'infernal', poder: K.poder, forma: forma, animal: K.clase === 'bestia', edad: '', confianza: K.confianza, ferocidad: K.ferocidad || '',
      aguante: K.fantasma ? 0 : K.aguante, fatiga: K.fatiga, ataques: ataquesDe(K), habilidades: K.habilidades, poderes: poderes, cualidades: partes.join(' '),
      rasgos: K.rasgos.map(r => r.n + ' ' + sgn(r.v)).join(', '), reputaciones: (K.reps || []).map(r => r.n + ' ' + r.v + ' (infernal)').join(', '),
      vis: K.vis ? K.vis + (K.vis === 1 ? ' peón' : ' peones') + ' de vis ' + (cr.visArte || forma) + (limpio(cr.visDonde) ? ', ' + limpio(cr.visDonde) : '') + (K.clase === 'bestia' ? '' : ' (solo si muere en su forma física)') : '',
      apariencia: limpio(cr.apariencia), penBono: K.penetracion, crea: copia(cr) };
    // una bestia corrupta guarda la edad y las Reputaciones que tuviera el animal en la ficha (esta creación no las toca)
    if (K.clase === 'bestia') { delete c.edad; delete c.reputaciones; }
    return { origen: 'reglas', nombre: limpio(cr.nombre), concepto: limpio(cr.concepto), tam: K.tam, car: K.car, c: c };
  }

  return { calcula: calcula, aFicha: aFicha, fuente: FUENTE_I, titulo: rehacer => (rehacer ? 'Rehacer criatura infernal' : 'Crear criatura infernal'),
    lineas: K => (K.clase === 'bestia' ? [lineaDato('concepto', 'Poder Infernal', 'Poder', String(K.poder), 'Bestia Corrupta da 5; cada Poder Infernal Mayor, 5, y cada Menor, 2'),
      lineaVD({ pv: K.pv, pd: K.pd, cap: null }, 'rasgos'),
      lineaPuntos('poderes', 'Poderes infernales', 'Pod.', K.poderes.length, K.mayores + K.menores, 'poderes'),
      lineaDato('final', 'Experiencia', 'PX', (K.xpGasto || 0) + ' px', 'sin máximo: las del animal', String(K.xpGasto || 0))]
      : [lineaDato('concepto', 'Poder Infernal', 'Poder', K.poder + ' · Jerarquía ' + K.jerarquia, 'el de su orden más el de su rango', String(K.poder)),
        K.fantasma ? lineaDato('car', 'Características físicas', 'Fís.', 'ninguna', 'un fantasma no tiene cuerpo', '—') : lineaPuntos('car', 'Características físicas', 'Fís.', K.ptsFis, K.presFis, 'puntos'),
        lineaPuntos('car', 'Características mentales', 'Ment.', K.ptsMen, K.presMen, 'puntos'),
        lineaVD(balanceVD(), 'rasgos'),
        lineaDato('final', 'Experiencia', 'PX', (K.xpGasto || 0) + ' px', 'el libro no da un máximo', String(K.xpGasto || 0))]),
    resumen: K => (K.clase === 'bestia' ? 'Poder Infernal ' + K.poder + (cr.forma ? ' (' + cr.forma + ')' : '') + ' · Virtudes ' + K.pv + ', Defectos ' + K.pd + ' · Poderes: ' + K.poderes.length + ' de ' + (K.mayores + K.menores)
      : 'Poder Infernal ' + K.poder + (cr.forma ? ' (' + cr.forma + ')' : '') + ' · Jerarquía ' + K.jerarquia + (K.fantasma ? ' · Fantasma, sin cuerpo' : ' · Físicas: ' + K.ptsFis + ' de ' + K.presFis) + ' · Mentales: ' + K.ptsMen + ' de ' + K.presMen),
    paneles: [['concepto', 'Concepto', pConcepto], ['car', 'Características', pCar], ['rasgos', 'Rasgos y Virtudes', pRasgos], ['poderes', 'Poderes', pPoderes], ['final', 'Toques finales', pFinal]] };
}
