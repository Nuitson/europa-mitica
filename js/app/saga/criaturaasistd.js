/* La creación paso a paso de un ángel con las reglas de «Realms of Power: The Divine» (cap. II, «Heaven's Host»), en cinco pasos: Coro y
   Poder, Características, Rasgos y Virtudes, Poderes y Toques finales. La ventana, la comprobación y los controles los pone
   criaturaasist.js (ctx); las reglas y sus textos están en criaturareglad.js, y el selector de Virtudes y Defectos del compendio, en
   criaturaelige.js. */
import { ARTS, ARTS_F, h } from '../base.js';
import { CHARS } from './state.js';
import { field } from './core.js';
import { sgn } from './rules.js';
import { ARMAS_NOMBRES, ataqueNatural } from './bestiarioregla.js';
import { heridasTxt } from './criaturas.js';
import { visM } from './criaturaregla.js';
import { AYUDA_HAB, AYUDA_HZ, AYUDA_VD, bloqueHab, bloqueVD, botonesPoderHz, cabeceraPoder, comoPj, conNombres, cuadroReglas, descFicha, efectosHab, fichaPoder, filaPoder, numeroP, puntosLista, lineaDato, lineaPuntos, lineaVD } from './criaturaelige.js';
import * as D from './criaturareglad.js';

const ABR = { Fuerza: 'Fue', Vitalidad: 'Vit', Destreza: 'Des', Rapidez: 'Rap' };
const nota = t => h('p', { class: 'fh', text: t });
const parrafos = t => String(t || '').split('\n').filter(Boolean).map(p => h('p', { class: 'fh', text: p }));
const copia = o => JSON.parse(JSON.stringify(o));
const nv = v => (isFinite(Number(v)) && v !== '' && v != null ? Number(v) : 0);
const limpio = v => String(v == null ? '' : v).trim();
const mini = (cab, filas) => h('div', { class: 'tw' }, h('table', { class: 'mini' }, [h('thead', null, h('tr', null, cab.map(t => h('th', { scope: 'col', text: t })))),
  h('tbody', null, filas.map(f => h('tr', null, f.map((x, i) => h(i ? 'td' : 'th', i ? { text: String(x) } : { scope: 'row', text: String(x) })))))]));
const dato = v => (v == null ? 'n/a' : sgn(v));
const pen = v => (v < 0 ? '−' + Math.abs(v) : String(v));
const puntos = c => c + (c === 1 ? ' punto' : ' puntos');
const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
const delCoro = c => (/^(dominaciones|autoridades|potestades)$/.test(c.k) ? 'de las ' : 'de los ') + c.n;
const FUENTE_D = 'Reglas de «Realms of Power: The Divine», cap. II «Heaven and Earth», apartado «Heaven\'s Host» (Atlas Games), licencia CC BY-SA 4.0; traducidas y resumidas aquí.';
/* sin armas con el Manto (Pelea): el puño del libro básico, y las armas naturales si su Manto es de bestia */
const ARMAS_D = ['Puño'].concat(ARMAS_NOMBRES);

export function reinoD(ctx) {
  const { cr, vivo, marca, numero, texto, area, lab, bloque, lista, casilla, filas, sig } = ctx;
  const calcula = c => D.calculaD(conNombres(c), CHARS, efectosHab(c));
  const pista = (t, l) => h('details', null, [h('summary', null, t)].concat(parrafos(l)));
  const poderesDe = keys => keys.map(k => D.PODERES_D[k].n).join(', ');
  const ARC = D.coroDe('arcangeles');

  /* ---------------------------------------------------------------- 1. Coro y Poder */
  function pConcepto() {
    const coro = D.coroDe(cr.coro);
    return h('div', null, [
      nota('Solo ángeles: el libro no da reglas para crear otros seres divinos (como Lupersus, una criatura de Dios que no es un ángel); para ellos, la ficha normal o una plantilla del Bestiario. Estas reglas son para el narrador: los ángeles no están pensados como personajes de jugador.'),
      field('Nombre', texto(() => cr.nombre, v => { cr.nombre = v; }, 'Asuryal, el heraldo de la liberación…'), null, 'req'),
      field('En una frase', texto(() => cr.concepto, v => { cr.concepto = v; }, 'Qué le ha encomendado Dios y cómo se muestra')),
      bloque('Coro', [lista(D.COROS_D.map(c => [c.k, c.n + ' (Poder Divino desde ' + c.min + ')']), () => cr.coro, v => { cr.coro = v; }, 'Coro', true), ...parrafos(coro.t),
        nota('De todo el coro: Rasgos ' + coro.rasgos.map(r => r[0] + ' ' + sgn(r[1])).join(', ') + '; poderes: ' + poderesDe(coro.pod) + '.'),
        nota('Los coros, del más exaltado al menos: Serafines, Querubines y Tronos (casi nunca dejan el Cielo); Dominaciones, Autoridades y Potestades (entre el Cielo y las regiones celestiales, o en la tierra si tienen allí sus tareas); Principados, Arcángeles y Ángeles (los que más tratan con el mundo y sus gentes).')]),
      coro.k === 'arcangeles' ? null : bloque('Arcángel', [casilla('Ostenta además el oficio de Arcángel', () => cr.arcangel, v => { cr.arcangel = v; }, true),
        nota('Un ángel de cualquier coro puede ser arcángel (Rafael es querubín; Uriel e Israfel, serafines): tiene lo de su coro y lo de los Arcángeles, con un Poder Divino de al menos ' + ARC.min + ', Rasgos ' + ARC.rasgos.map(r => r[0] + ' ' + sgn(r[1])).join(', ') + ' y los poderes ' + poderesDe(ARC.pod) + '.')]),
      coro.k === 'autoridades' ? bloque('Su oficio', [texto(() => cr.oficio, v => { cr.oficio = v; }, 'Una flor, el río, la tormenta, el invierno…', 24),
        nota('La parte de la creación de la que se encarga con su Autoridad divina. Su Poder Divino va con ella: una flor, 5; una tormenta o una montaña, 15 o 20; el invierno, 40; el sol, 70.')]) : null,
      bloque('Poder Divino', [lab('Puntuación', numero(() => cr.poder, v => { cr.poder = v; }, 'Poder Divino', 4.5, { min: '1' })),
        vivo(K => [h('b', { text: 'Poder Divino ' + K.poder }), ' (al menos ' + K.minimo + (K.arc && K.coro.k !== 'arcangeles' ? ', por ser arcángel' : ' en su coro') + '). Da una Resistencia Mágica igual y tantos Puntos de Poder, sus Características mentales (' + sgn(K.mental) + ') y su Clarividencia para hallar regiones de otros reinos (' + K.clarividencia + ').'])]),
      bloque('Forma de su Poder', [lista([['', 'Forma…']].concat(ARTS_F.map(f => [f, f])), () => cr.forma, v => { cr.forma = v; }, 'Forma del Poder'),
        nota('La que va junto a su Poder Divino: con ella se le afecta y se protege de él cuando lleva su Manto (en forma espiritual, solo con Mentem o Vim). En los ángeles del libro, casi siempre Corpus; también Mentem o Ignem.')]),
      sig('car')].filter(Boolean));
  }

  /* ---------------------------------------------------------------- 2. Características */
  function pCar() {
    return h('div', null, [
      bloque('Características mentales', [vivo(K => 'Inteligencia, Percepción, Presencia y Comunicación ' + sgn(K.mental) + ': salen de su Poder Divino (+1 con un Poder de 1 a 10, +2 de 11 a 20… +9 con 90). Los ángeles son intelecto puro.')]),
      bloque('Características físicas de su Manto (7 puntos, como en la creación detallada: +1 cuesta 1, +2 cuesta 3, +3 cuesta 6; las negativas dan esos puntos)', [
        h('div', { class: 'fld-row' }, D.FISICAS.map(k => lab(ABR[k], numero(() => cr.car[k] || 0, v => { cr.car[k] = v; }, k, 4)))),
        lab('Puntos de más (los de Mejores Características se suman solos; los ángeles muy poderosos tienen más de 7; por encima de +3, +4 cuesta 10 y +5, 15)', numero(() => cr.extraFis, v => { cr.extraFis = v; }, 'Puntos de más para las físicas', 4, { min: '0' })),
        vivo(K => 'Gastados ' + K.ptsFis + ' de ' + K.presFis + '. Sin el Manto no tiene Características físicas: solo actúa en el mundo con sus poderes.')]),
      bloque('Tamaño de su Manto', [numero(() => cr.tam, v => { cr.tam = v; }, 'Tamaño del Manto', 4.5),
        nota('0 es un humano adulto. Su Manto puede parecer cualquier cosa (en los del libro, de 0 a +2).')]),
      sig('rasgos')]);
  }

  /* ---------------------------------------------------------------- 3. Rasgos y Virtudes */
  function pRasgos() {
    const [rCuerpo, rMas] = filas(cr.rasgos, { n: '', v: 3 }, [['n', 'Justo, Paciente, Implacable…', 't', 14], ['v', 'Valor', 'n', 4]]);
    const [repCuerpo, repMas] = filas(cr.reps, { n: '', v: 1, t: '' }, [['n', 'Consejero, Heraldo…', 't', 14], ['v', 'Valor', 'n', 4], ['t', 'Dónde (local, entre los teólogos…)', 't', 16]]);
    return h('div', null, [
      bloque('Rasgos de Personalidad', [vivo(K => 'Los de todo ángel y los de su coro' + (K.arc && K.coro.k !== 'arcangeles' ? ' y de los Arcángeles' : '') + ': ' + K.rasgos.filter(r => r.fijo).map(r => r.n + ' ' + sgn(r.v)).join(', ') + '.'), rCuerpo, rMas,
        nota('Los suyos, los que pidan su oficio y su papel. Un ángel es perfectamente bueno: no tiene Rasgos pecaminosos a favor (alguno en contra, sí).')]),
      bloque('Confianza', [h('div', { class: 'fld-row' }, [lab('Puntuación', numero(() => cr.conf, v => { cr.conf = v; }, 'Puntuación de Confianza', 4, { min: '0', max: '9' })),
        lab('Puntos (0: el triple)', numero(() => cr.confPts, v => { cr.confPts = v; }, 'Puntos de Confianza', 4, { min: '0' }))]),
        vivo(K => (K.confianza ? 'Confianza ' + K.confianza + '.' : 'Sin Confianza.') + ' El libro no da una regla: los ángeles de ejemplo tienen de 1 a 7, a menudo con más Puntos que el triple (2 (5), 3 (12), 7 (50)…).')]),
      bloque('Reputaciones', [repCuerpo, repMas]),
      bloque('Virtudes y Defectos', [nota(AYUDA_VD),
        ...bloqueVD({ lista: cr.vd, cambio: marca, pj: () => comoPj(cr), balance: balanceVD, reglas: reglasVD }),
        nota('Los del compendio que le vayan (Alentador, Mirada penetrante, Constitución resistente, Vigoroso, Duro…), sin equilibrar. Lo que hagan se apunta en su sitio (Duro, en el Aguante de más).')]),
      sig('poderes')]);
  }

  /* el contador de la pestaña de Virtudes y Defectos: los puntos, sin equilibrar */
  const balanceVD = () => Object.assign(puntosLista(ctx.K().lista), { cap: null, st: 'ok', msg: 'No tienen que equilibrarse: los ángeles no son personajes de jugador.' });
  /* las reglas de la pestaña: las de «Realms of Power: The Divine», cap. II */
  const reglasVD = () => cuadroReglas([
    ['angel', 'Ángeles', ['Los del compendio que le vayan (Alentador, Mirada penetrante, Constitución resistente, Vigoroso, Duro…), sin equilibrar.', 'Lo que hagan se apunta en su sitio (Duro, en el Aguante de más).', 'Sin el Manto no tiene Características físicas: solo actúa en el mundo con sus poderes.']]],
    'angel',
    'Estas reglas son para el narrador: los ángeles no están pensados como personajes de jugador, así que no equilibran sus Virtudes y Defectos.');

  /* ---------------------------------------------------------------- 4. Poderes */
  function pPoderes() {
    const K0 = calcula(cr);
    const fijos = K0.poderes.filter(p => p.fijo).map(p => h('details', { class: 'cr-card' }, [h('summary', null, [h('b', { text: p.n }), ' · ' + (p.costeTxt || puntos(p.coste)) + ', Ini ' + sgn(p.ini) + (p.forma ? ', ' + p.forma : '') + ' · Penetración ' + pen(p.pen)]), ...parrafos(p.desc)]));
    const nuevoP = () => ({ n: '', coste: 1, ini: 0, tec: '', forma: '', nivel: 0, alc: '', dur: '', obj: '', desc: '' });
    const pCuerpo = h('div');
    const dibP = () => pCuerpo.replaceChildren(...(cr.poderes.length ? [cabeceraPoder('Coste', 'Iniciativa')] : []), ...cr.poderes.map((x, i) => filaPoder(x, {
      cambia: marca, quita: () => { cr.poderes.splice(i, 1); ctx.sucio(); dibP(); ctx.refresca(); },
      chico: ['Coste', numeroP(() => x.coste, v => { x.coste = v; }, 'Coste', marca)], ancho: ['Iniciativa', numeroP(() => x.ini, v => { x.ini = v; }, 'Iniciativa', marca)],
      calc: vivo(K => (limpio(x.n) ? 'Penetración ' + pen(K.poder - 5 * Math.max(0, Math.trunc(nv(x.coste))) + K.penetracion) + '.' : '')) })));
    dibP();
    const pMas = h('button', { type: 'button', class: 'lnk', onclick: () => { cr.poderes.push(nuevoP()); ctx.sucio(); dibP(); ctx.refresca(); } }, '+ Añadir un poder');
    return h('div', null, [
      bloque('Los poderes de todos los ángeles y los de su coro' + (K0.arc && K0.coro.k !== 'arcangeles' ? ' y de los Arcángeles' : ''), fijos),
      bloque('Otros poderes', [pCuerpo, pMas,
        botonesPoderHz({ lista: cr.poderes, cambia: () => { ctx.sucio(); dibP(); ctx.refresca(); }, aMano: () => { cr.poderes.push(nuevoP()); ctx.sucio(); dibP(); ctx.refresca(); },
          // como la Bendición de los poderes santos: su nivel / 10
          aPoder: hz => ({ coste: Math.ceil(Math.max(0, Number(hz.nivel) || 0) / 10), ini: 0 }) }),
        nota(AYUDA_HZ + ' Un poder hecho así empieza costando su nivel / 10, como la Bendición de los poderes santos, con Iniciativa 0: cámbialo si el narrador decide otra cosa.'),
        nota('El libro no da una fórmula para el coste y la Iniciativa de los poderes propios de cada ángel: los pone el narrador. Como referencia, los del libro cuestan de 0 a 30 puntos, y la Bendición de los poderes santos cuesta su nivel / 10. Penetración = Poder − 5 × coste + Penetración.')]),
      vivo(K => 'Además, todo ángel puede ser en cualquier momento el conducto de un milagro, la Voluntad de Dios. Su habla por iluminación tiene Penetración ' + pen(K.penetracion) + ' (0 más su Penetración): a los magi y a quien tenga Resistencia Mágica a menudo les habla en su lengua, con el Manto.'),
      sig('final')]);
  }

  /* ---------------------------------------------------------------- 5. Toques finales */
  const ataquesDe = K => {
    const pelea = K.habilidades.find(x => /^pelea$/i.test(x.n)), p0 = pelea ? pelea.v : 0, car = { rap: K.car.Rapidez, des: K.car.Destreza, fue: K.car.Fuerza };
    return cr.armas.map(a => {
      const esp = !!(pelea && pelea.esp && (pelea.esp.toLowerCase() === a.toLowerCase() || (a === 'Puño' && /^puñ/i.test(pelea.esp))));
      if (a === 'Puño') { const p = p0 + (esp ? 1 : 0); return { n: 'Puño', ini: car.rap, ata: car.des + p, def: car.rap + p, dan: car.fue }; }
      return ataqueNatural(car, p0, esp, a);
    }).filter(Boolean);
  };
  function pFinal() {
    const armas = h('div', { class: 'fld-row', style: 'flex-wrap:wrap' }, ARMAS_D.map(a => h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: cr.armas.includes(a), onchange: ev => { cr.armas = cr.armas.filter(x => x !== a); if (ev.target.checked) cr.armas.push(a); marca(); } }), ' ' + a])));
    const K0 = calcula(cr);
    return h('div', null, [
      bloque('Habilidades', [nota('El libro no da puntos de experiencia a los ángeles: tienen las Habilidades que pidan su oficio y su papel (en los del libro, de 1 a 15; casi todos, Conocimiento del Dominio, que en la rejilla es «Con. divino», y Teología). Pelea da sus ataques sin armas; Penetración se suma a la de todos sus poderes. Su Clarividencia para hallar regiones ya va con su Poder. ' + AYUDA_HAB),
        ...bloqueHab({ lista: cr.hab, cambio: marca, pj: () => comoPj(cr), fx: () => efectosHab(cr), libre: true }),
        vivo(K => 'Experiencia en Habilidades: ' + K.xpGasto + ' puntos (el libro no da un máximo).')]),
      bloque('Combate con su Manto', [nota('Sin armas, con Pelea (las que lleve van en el Equipo de la ficha):'), armas,
        lab('Aguante de más (Duro…)', numero(() => cr.aguanteExtra, v => { cr.aguanteExtra = v; }, 'Aguante de más', 4)),
        lab('Niveles de Fatiga (si no son los corrientes)', texto(() => cr.fatiga, v => { cr.fatiga = v; }, 'OK, 0, −1, −3, −5, Inconsciente', 22)),
        vivo(K => { const l = ataquesDe(K); return l.length ? mini(['Ataque', 'Ini', 'Atq', 'Def', 'Daño'], l.map(a => [a.n, dato(a.ini), dato(a.ata), dato(a.def), dato(a.dan)])) : nota('Sin ataques.'); }, 'div'),
        vivo(K => 'Aguante ' + sgn(K.aguante) + ' · Fatiga: ' + K.fatiga + ' · Heridas (Tamaño ' + sgn(K.tam) + '): ' + heridasTxt(K.tam) + '. Solo con el Manto: en forma espiritual no tiene heridas ni Fatiga.')]),
      bloque('Vis', [h('div', { class: 'fld-row' }, [lab('Peones', numero(() => (limpio(cr.visN) === '' ? K0.vis : cr.visN), v => { cr.visN = v; }, 'Peones de vis', 4, { min: '0' })),
        lab('De qué Arte', lista([['', 'La Forma de su Poder']].concat(ARTS.map(a => [a, a])), () => cr.visArte, v => { cr.visArte = v; }, 'Arte del vis')),
        texto(() => cr.visDonde, v => { cr.visDonde = v; }, 'Dónde: en la lengua, en cada mano…', 20)]),
        vivo(K => K.vis + (K.vis === 1 ? ' peón' : ' peones') + ' de vis ' + (cr.visArte || cr.forma || '') + ', en su Manto. El libro no da una regla para los ángeles: los suyos llevan de 1 a 20 peones (lo corriente, uno por cada 5 de Poder: ' + visM(K.poder) + ').')]),
      bloque('Recuperación del Poder', [nota('El libro no da una regla propia para los ángeles: recupera toda su Reserva en un día, a ritmo constante, como la mayoría de las criaturas.')]),
      bloque('Nombre verdadero', [texto(() => cr.nombreVerdadero, v => { cr.nombreVerdadero = v; }, 'Si lo sabe el narrador', 24), nota(D.NOMBRE_D)]),
      field('Apariencia', area(() => cr.apariencia, v => { cr.apariencia = v; }, 'Cómo se muestra con su Manto y a qué se dedica')),
      pista('Lo que tienen todos los ángeles', D.TODOS_D),
      nota('Equipo, en la ficha de la criatura.')]);
  }

  /* ---------------------------------------------------------------- lo creado, en forma de ficha */
  function aFicha() {
    const K = calcula(cr), forma = cr.forma || '', partes = [];
    partes.push((K.coro.k === 'arcangeles' ? 'Arcángel' : 'Ángel del coro ' + delCoro(K.coro) + (K.arc ? ', y arcángel' : '')) + (K.coro.k === 'autoridades' && limpio(cr.oficio) ? '. Su oficio: ' + limpio(cr.oficio) : '') + '.');
    if (K.lista.length) partes.push('Virtudes y Defectos: ' + K.lista.map(x => x.n).join(', ') + '.');
    partes.push('Como todos los ángeles, puede ser el conducto de un milagro; sin el Manto solo le afectan Mentem y Vim, y no tiene heridas ni Fatiga; es inmune a la magia que le haría obrar contra sus Rasgos, y la magia no le invoca ni le obliga; si su Poder Divino baja de 0, queda destruido para siempre. Percibe por su intelecto (ve en la oscuridad y a través de las ilusiones), sabe el tipo y el nivel de las auras, que no le afectan, y tiene Clarividencia ' + K.clarividencia + ' para hallar regiones de otros reinos. Sin el Manto habla por iluminación, con Penetración ' + pen(K.penetracion) + '.');
    if (limpio(cr.nombreVerdadero)) partes.push('Nombre verdadero: ' + limpio(cr.nombreVerdadero) + ' (Conexión Arcana indefinida; +5 al multiplicador de Penetración).');
    partes.push('Reinos de Poder: Divino. Recupera toda la Reserva en un día.');
    const poderes = K.poderes.filter(p => limpio(p.n)).map(p => ({ n: p.n, coste: p.coste, ini: p.ini, forma: p.forma || forma, ...fichaPoder(p, ''),
      desc: [p.costeTxt ? 'Coste: ' + p.costeTxt + '.' : '', descFicha(p)].filter(Boolean).join(' ') }));
    return { origen: 'reglas', nombre: limpio(cr.nombre), concepto: limpio(cr.concepto), tam: K.tam, car: K.car,
      c: { reino: 'divina', poder: K.poder, forma: forma, animal: false, confianza: K.confianza, ferocidad: '', aguante: K.aguante, fatiga: K.fatiga,
        ataques: ataquesDe(K), habilidades: K.habilidades, poderes: poderes, cualidades: partes.join(' '),
        rasgos: K.rasgos.map(r => r.n + ' ' + sgn(r.v)).join(', '), reputaciones: K.reps.map(r => r.n + ' ' + r.v + (r.t ? ' (' + r.t + ')' : '')).join(', '),
        vis: K.vis ? K.vis + (K.vis === 1 ? ' peón' : ' peones') + ' de vis ' + (cr.visArte || forma) + (limpio(cr.visDonde) ? ', ' + limpio(cr.visDonde) : '') : '',
        apariencia: limpio(cr.apariencia), penBono: K.penetracion, crea: copia(cr) } };
  }

  return { calcula: calcula, aFicha: aFicha, fuente: FUENTE_D, titulo: rehacer => (rehacer ? 'Rehacer ángel' : 'Crear ángel'),
    lineas: K => [Object.assign(lineaDato('concepto', 'Poder Divino', 'Poder', K.poder + ' (mínimo ' + K.minimo + ')', K.poder < K.minimo ? 'por debajo del mínimo de su coro' : 'el de su coro, o más', String(K.poder)),
      { st: K.poder < K.minimo ? 'over' : 'ok' }),
      lineaPuntos('car', 'Características físicas', 'Fís.', K.ptsFis, K.presFis, 'puntos'),
      lineaDato('car', 'Características mentales', 'Ment.', sgn(K.mental), 'salen de su Poder Divino'),
      lineaVD(balanceVD(), 'rasgos'),
      lineaDato('final', 'Experiencia', 'PX', (K.xpGasto || 0) + ' px', 'el libro no da un máximo', String(K.xpGasto || 0))],
    resumen: K => 'Poder Divino ' + K.poder + (cr.forma ? ' (' + cr.forma + ')' : '') + ' · ' + mayus(K.coro.uno) + (K.arc && K.coro.k !== 'arcangeles' ? ' y arcángel' : '') + ' · Físicas: ' + K.ptsFis + ' de ' + K.presFis + ' · Mentales ' + sgn(K.mental),
    paneles: [['concepto', 'Coro y Poder', pConcepto], ['car', 'Características', pCar], ['rasgos', 'Rasgos y Virtudes', pRasgos], ['poderes', 'Poderes', pPoderes], ['final', 'Toques finales', pFinal]] };
}
