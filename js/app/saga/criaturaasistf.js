/* La creación paso a paso de un ser feérico, con las reglas de «Reinos de Poder: Feérico», cap. III «Personajes feéricos»: Concepto y forma,
   Poder y Virtudes, Simulaciones, Poderes y Toques finales. La ventana, la comprobación y los controles los pone criaturaasist.js (ctx);
   las reglas están en criaturareglaf.js, los textos del libro en criaturadatosf.js y el selector de Virtudes y Defectos del compendio
   (los «del libro básico» y los demás), en criaturaelige.js. */
import { imgSer } from '../imagenvd.js';
import { apaga, ARTS_F, h } from '../base.js';
import { CHARS } from './state.js';
import { field, sel, toast } from './core.js';
import { sgn } from './rules.js';
import { ARMAS_NOMBRES, ataqueNatural, EJEMPLOS_TAMANO } from './bestiarioregla.js';
import { heridasTxt } from './criaturas.js';
import { AYUDA_HAB, AYUDA_HZ, AYUDA_VD, bloqueHab, bloqueVD, botonesPoderHz, cabeceraPoder, comoPj, conNombres, cuadroReglas, descFicha, efectosHab, fichaPoder, disenoP, filaPoder, tipoFila, lineaDato, lineaPuntos, lineaVD } from './criaturaelige.js';
import { vdFx } from '../creation/rules.js';
import * as F from './criaturareglaf.js';
import { PODERES_F, TABUES_F, TEXTOS_F, VD_F } from './criaturadatosf.js';

const ABR = { Inteligencia: 'Int', Percepción: 'Per', Presencia: 'Pre', Comunicación: 'Com', Fuerza: 'Fue', Vitalidad: 'Vit', Destreza: 'Des', Rapidez: 'Rap' };
const nota = t => h('p', { class: 'fh', text: t });
const parrafos = t => String(t || '').split('\n').filter(Boolean).map(p => h('p', { class: 'fh', text: p }));
const copia = o => JSON.parse(JSON.stringify(o));
const nv = v => (isFinite(Number(v)) && v !== '' && v != null ? Number(v) : 0);
const limpio = v => String(v == null ? '' : v).trim();
const mini = (cab, filas, titulo) => h('div', { class: 'tw' }, h('table', { class: 'mini' }, [titulo ? h('caption', { text: titulo }) : null,
  h('thead', null, h('tr', null, cab.map(t => h('th', { scope: 'col', text: t })))), h('tbody', null, filas.map(f => h('tr', null, f.map((x, i) => h(i ? 'td' : 'th', i ? { text: String(x) } : { scope: 'row', text: String(x) })))))].filter(Boolean)));
const dato = v => (v == null ? 'n/a' : sgn(v));
const VD = {};
VD_F.forEach(d => { VD[d.n] = d; });
const texto1 = k => (VD[k] ? VD[k].t : '');
const VALOR_TXT = d => (d.v === 'G' ? 'gratuita' : (d.d === 'D' ? 'Defecto ' : 'Virtud ') + ({ M: 'Mayor', m: 'Menor', Mm: 'Mayor o Menor' })[d.v]);
const VALOR_N = { V: 'Virtud', D: 'Defecto', G: 'gratuita' };
const FUENTE_F = 'Reglas y textos de «Reinos de Poder: Feérico», cap. III «Personajes feéricos» («Realms of Power: Faerie», Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0.';
/* los Defectos de Personalidad cuentan aparte (hasta tres Menores y uno Mayor): pm y pM */
const tipoF = x => { const t = tipoFila(x); return t[0] === 'd' && x.cat === 'Personalidad' ? 'p' + t[1] : t; };
/* lo que un ser feérico no puede tener del compendio (cap. III, «Virtudes y Defectos inapropiados») */
const bloqueoF = e => (vdFx(e, e.clase) === 'don' ? 'Un ser feérico no puede tener El Don.'
  : e.cat === 'Hermética' ? 'Un ser feérico no puede tener Virtudes ni Defectos de la magia Hermética.'
    : e.cat === 'Estatus Social' && e.clase === 'virtud' ? 'Un ser feérico no tiene Virtudes de Estatus Social humano: las sustituye su Interacción social (si parece parte de la sociedad humana, Infiltrador).' : '');

export function reinoF(ctx) {
  const { cr, vivo, marca, numero, texto, area, lab, bloque, lista, casilla, filas, sig, refresca, sucio, registra } = ctx;
  const calcula = c => F.calculaF(conNombres(c), CHARS, VD_F, efectosHab(c));
  const abr = k => (k === 'Inteligencia' && !cr.intel ? 'Ast' : ABR[k]);
  const pista = (t, l) => h('details', null, [h('summary', null, t)].concat(parrafos(l)));

  /* ---------------------------------------------------------------- 1. Concepto y forma */
  function pConcepto() {
    const cuerpoN = (F.CUERPOS_F.find(x => x[0] === cr.cuerpo) || F.CUERPOS_F[0])[1], cog = F.COGNICION_F.find(x => x[0] === cr.cognicion) || F.COGNICION_F[1];
    const humano = cr.cuerpo !== 'bestia';
    return h('div', null, [
      field('Nombre', texto(() => cr.nombre, v => { cr.nombre = v; }, 'Pedro el Pardo, la dama del lago…'), null, 'req'),
      field('En una frase', texto(() => cr.concepto, v => { cr.concepto = v; }, 'Qué papel juega en las historias de los humanos')),
      bloque('Papel en la saga', [lista(F.PAPELES_F, () => cr.papel, v => { cr.papel = v; }, 'Papel en la saga', true),
        nota(cr.papel === 'pnj' ? 'Un personaje no jugador no necesita equilibrar sus Virtudes y Defectos y puede tener más Simulaciones que un personaje recién creado.'
          : cr.papel === 'magus' ? 'Como un magus: una Virtud gratis y luego hasta 20 puntos de Virtudes, pagadas con Defectos a dos puntos de Virtud por cada punto de Defecto.'
            : 'Como un compañero: hasta 10 puntos de Virtudes, equilibradas con los mismos puntos de Defectos.')]),
      bloque('Forma física (Virtud Menor obligatoria: ninguna forma es gratis, todas regeneran y van más allá de las mortales)', [
        lista(F.CUERPOS_F, () => cr.cuerpo, v => { cr.cuerpo = v; cr.intel = v !== 'bestia'; }, 'Forma física', true), ...parrafos(texto1(cuerpoN)),
        cr.cuerpo === 'bestia' ? nota('Usa las estadísticas del animal mundano (el «Libro de los Animales Mundanos» de «Reinos de Poder: La Magia», o el Bestiario). Las limitaciones de su forma, como no tener manos o no hablar, no se cogen como Defectos; para hablar, Simulaciones de idiomas o Lenguaje Feérico.')
          : cr.cuerpo === 'hibrida' ? nota('Una forma humana con partes de animal: si solo son de aspecto no cambian nada; si dan ventajas, son Virtudes Menores. Sus armas naturales (dientes, garras, cuernos, pezuñas) usan Pelea y no piden Virtud.') : null,
        casilla(cr.cuerpo === 'bestia' ? 'Inteligente (cambia la Astucia del animal por Inteligencia; gratis)' : 'Con verdadera Inteligencia (si no, Astucia)', () => cr.intel, v => { cr.intel = v; }, true),
        nota('Inmaterial: diseña el cuerpo que asume y coge el Defecto Carne Intangible (en Poder y Virtudes); los poderes Eidolón y Materia Libre le sirven.')]),
      bloque('Cognición (una, obligatoria)', [lista(F.COGNICION_F.map(x => [x[0], x[1] + ' (' + (x[2] === 'G' ? 'gratuita' : (x[2] === 'D' ? 'Defecto Menor' : 'Virtud Menor')) + ')']), () => cr.cognicion, v => { cr.cognicion = v; }, 'Cognición', true),
        ...parrafos(texto1(cog[1])), pista('Qué es la cognición', TEXTOS_F.cognicion)]),
      bloque(humano ? 'Características (7 puntos, como en el libro básico: +1 cuesta 1, +2 cuesta 3, +3 cuesta 6; las negativas dan esos puntos; entre −3 y +3)' : 'Características (las del animal)', [
        h('div', { class: 'fld-row' }, CHARS.map(k => lab(abr(k), numero(() => cr.car[k] || 0, v => { cr.car[k] = v; }, k, 4, { min: '-9', max: '9' })))),
        humano ? lab('Otros puntos de más (los de Mejores Características se suman solos)', numero(() => cr.extraCar, v => { cr.extraCar = v; }, 'Puntos de más por Virtudes', 4, { min: '0' })) : null,
        vivo(K => (K.humano ? 'Gastados ' + K.ptsCar + ' de ' + K.presCar + '. ' : '') + 'Con el Tamaño: ' + CHARS.map(k => abr(k) + ' ' + sgn(K.car[k])).join(', ') + ' (Tamaño ' + sgn(K.tam) + ').')]),
      bloque('Tamaño', [numero(() => cr.tam, v => { cr.tam = v; }, 'Tamaño', 4.5),
        humano ? nota('Un humanoide elige su Tamaño y coge lo que pide (las Virtudes y Defectos cuentan en el equilibrio); desde ±2 suma dos veces el Tamaño a la Fuerza y lo resta de la Rapidez. Fuera de +2 a −3 cuesta encajarlos en una saga.') : nota('El del animal (ya cuenta en sus Características). Ejemplos: ' + EJEMPLOS_TAMANO.map(x => x[0] + ' ' + String(x[1]).toLowerCase()).join(', ') + '.'),
        humano ? mini(['Tamaño', 'Coge', 'Fuerza', 'Rapidez'], F.TABLA_TAM_F) : null,
        humano ? vivo(K => { const l = F.vdTamano(K.tam); return l.length ? 'Por su Tamaño: ' + l.map(x => x.n + (x.veces > 1 ? ' ×' + x.veces : '') + ' (' + (x.d === 'V' ? 'Virtud' : 'Defecto') + (x.v === 3 ? ' Mayor' : ' Menor') + ')').join(', ') + '.' : 'Tamaño humano: no coge nada.'; }) : null]),
      sig('virtudes')]);
  }

  /* ---------------------------------------------------------------- 2. Poder y Virtudes */
  function pVirtudes() {
    const soc = F.SOCIAL_F.find(x => x[0] === cr.social) || F.SOCIAL_F[0];
    const [tCuerpo, tMas] = filas(cr.tabues, { k: 'Protección Tradicional', tipo: '', o: '' }, [['k', 'Tabú', 's', 0, Object.keys(F.TABU_VALOR).map(k => [k, k + ' (Defecto ' + (F.TABU_VALOR[k] === 3 ? 'Mayor' : 'Menor') + ')'])],
      ['tipo', 'Contra qué', 's', 0, [['', 'Contra qué…']].concat(TABUES_F.map(t => [t[0], t[0]]))], ['o', 'detalle (el ajo, su nombre verdadero…)', 't', 16]]);
    const elegidas = h('div');
    const dibElegidas = () => {
      const l = cr.vf.map((x, i) => {
        const d = VD[x.k];
        if (!d) return null;
        const op = F.OPCION_F[x.k] ? (F.OPCION_F[x.k] === 'arma' && cr.armas.length ? sel([['', 'Arma natural…']].concat(cr.armas.map(a => [a, a])), x.o || '', v => { x.o = v; marca(); }, { 'aria-label': 'Arma de ' + x.k })
          : texto(() => x.o, v => { x.o = v; }, F.OPCION_F[x.k] === 'arma' ? 'arma (elígelas en Toques finales)' : F.OPCION_F[x.k], 14)) : null;
        const may = d.v === 'Mm' ? h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: !!x.M, onchange: ev => { x.M = ev.target.checked; marca(); } }), ' Mayor']) : null;
        return h('div', { class: 'rep-row' }, [h('span', { class: 'con-dib' }, [imgSer({ n: x.k }, d.d === 'D' ? 'defecto' : 'virtud', 'hada'), h('span', { text: x.k + ' (' + VALOR_TXT(d) + ')' })]), op, may,
          h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + x.k, onclick: () => { cr.vf.splice(i, 1); sucio(); dibElegidas(); refresca(); } }, '×')].filter(Boolean));
      }).filter(Boolean);
      elegidas.replaceChildren(...(l.length ? l : [nota('Todavía ninguna de la lista: elígelas abajo.')]));
    };
    dibElegidas();
    const grupo = ([g, titulo]) => h('details', { class: 'cr-card' }, [h('summary', null, [h('b', { text: titulo })]),
      ...VD_F.filter(d => d.g === g).map(d => {
        const add = h('button', { type: 'button', class: 'btn ghost' }, 'Añadir');
        add.addEventListener('click', () => { cr.vf.push({ k: d.n, o: '', M: false }); sucio(); dibElegidas(); refresca(); });
        registra(() => { apaga(add, !F.REPETIBLES_F.includes(d.n) && cr.vf.some(x => x.k === d.n) ? 'Ya la tiene y no se puede repetir.' : ''); });
        return h('details', null, [h('summary', { class: 'con-dib' }, [imgSer(d, d.d === 'D' ? 'defecto' : 'virtud', 'hada'), d.n + ' (' + VALOR_TXT(d) + ')']), ...parrafos(d.t), h('div', { class: 'actions' }, [add])]);
      })]);
    const gratisSel = () => sel([['', 'Elige la Virtud gratuita…']].concat(ctx.K().lista.filter(x => x.d === 'V').map(x => [x.n, x.n])), cr.gratisMagus || '', v => { cr.gratisMagus = v; marca(); }, { 'aria-label': 'Virtud gratuita del magus' });
    const gratisCaja = h('div');
    if (cr.papel === 'magus') registra(() => gratisCaja.replaceChildren(lab('Virtud gratuita del magus', gratisSel())));
    return h('div', null, [
      vivo(K => {
        const inc = K.vf.filter(x => x.k === 'Poder Feérico Incrementado').map(x => (x.M ? '+15' : '+5'));
        return [h('b', { text: 'Poder Feérico ' + K.poder }), ': ' + (K.vf.some(x => x.k === 'Disminución del Poder') ? '1 por Disminución del Poder' : '5 de partida') + (inc.length ? ' ' + inc.join(' ') + ' (Poder Feérico Incrementado)' : '') +
          (K.lugar != null ? '; ' + K.lugar + ' en su Tiempo o Lugar de Poder' : '') + '. Da una Resistencia Mágica igual y tantos Puntos de Poder, que gasta en sus poderes.'];
      }),
      bloque('Forma de su Poder', [lista([['', '—']].concat(ARTS_F.map(f => [f, f])), () => cr.forma, v => { cr.forma = v; }, 'Forma del Poder'), nota('La Forma de su naturaleza (la de su vis y la que cuenta para la Resistencia Mágica).')]),
      bloque('Interacción social (obligatoria; sustituye al Estatus Social)', [lista(F.SOCIAL_F.map(x => [x[0], x[0] + ' (' + (x[1] === 'G' ? 'gratuita' : (x[1] === 'D' ? 'Defecto ' : 'Virtud ') + (x[2] === 3 ? 'Mayor' : x[0] === 'Infiltrador' ? 'Menor o Mayor' : 'Menor')) + ')']), () => cr.social, v => { cr.social = v; }, 'Interacción social', true),
        soc[0] === 'Infiltrador' ? casilla('Infiltrador Mayor', () => cr.socialMayor, v => { cr.socialMayor = v; }) : null, ...parrafos(texto1(soc[0])), pista('Cómo funciona', TEXTOS_F.social)]),
      bloque('Tabúes (al menos uno: si lo rompe o toca la protección, se quema y no se regenera ante ella)', [tCuerpo, tMas,
        h('details', null, [h('summary', null, 'Los tabúes del libro'), pista('Protección Tradicional (Defecto Menor)', texto1('Protección Tradicional')), pista('Protección Suprema (Defecto Mayor)', texto1('Protección Suprema')),
          ...TABUES_F.map(t => pista(t[0], t[1]))])]),
      bloque('Virtudes y Defectos feéricos elegidos', [elegidas]),
      ...F.GRUPOS_F.map(grupo),
      bloque('Otras Virtudes y Defectos (del compendio)', [nota(AYUDA_VD),
        ...bloqueVD({ lista: cr.vd, cambio: marca, pj: () => Object.assign(comoPj(cr), { hab: cr.sim || [] }), balance: balanceVD, con: ' con las demás de la creación (forma, cognición, tabúes…)', reglas: reglasVD, tipo: tipoF, bloqueo: bloqueoF }),
        nota('Los seres feéricos no tienen El Don ni Virtudes o Defectos de la magia Hermética, ni Virtudes de Estatus Social o de educación humana; las Divinas e Infernales, solo de acuerdo con la compañía. Defectos de Personalidad: hasta tres Menores y uno Mayor.'),
        pista('Virtudes y Defectos inapropiados', TEXTOS_F.inapropiadas)]),
      gratisCaja,
      vivo(K => {
        const l = K.lista.map(x => x.n + (x.d === 'G' ? ' (gratuita)' : ' (' + (x.d === 'V' ? '+' : '−') + x.v + ')'));
        return [h('b', { text: 'Virtudes: ' + K.pv + ' puntos · Defectos: ' + K.pd + ' puntos' }), (K.libre ? ' (' + K.libre + ' de la Virtud gratuita)' : '') + '. ' + l.join(', ') + '.'];
      }),
      sig('simulaciones')]);
  }

  /* el contador de la pestaña de Virtudes y Defectos, con todas las de la creación: un compañero equilibra como un personaje (hasta 10
     puntos); un magus, tras su Virtud gratuita, paga dos puntos de Virtud con cada punto de Defecto (hasta 20 y 10); un personaje no
     jugador no las equilibra */
  function balanceVD() {
    const K = ctx.K(), b = { pv: K.pv, pd: K.pd, cap: cr.papel === 'pnj' ? null : 10 };
    if (cr.papel === 'pnj') return Object.assign(b, { st: 'ok', msg: 'Un personaje no jugador no tiene que equilibrarlas.' });
    if (cr.papel !== 'magus') return b;
    const v = K.pv - K.libre, pide = 2 * K.pd, sin = K.libre ? ' sin la gratuita' : '';
    let st = 'ok', msg = 'Equilibrado: dos puntos de virtud por cada punto de defecto.';
    if (K.pd > 10) { st = 'over'; msg = 'Te pasas: los defectos pasan del máximo de 10.'; }
    else if (v > 20) { st = 'over'; msg = 'Te pasas: hasta 20 puntos de virtudes además de la gratuita.'; }
    else if (v > pide) { st = 'over'; msg = 'Faltan defectos: las virtudes valen ' + v + ' puntos' + sin + ' y los defectos pagan ' + pide + ' (dos por punto).'; }
    else if (v < pide) { st = 'under'; msg = 'Sobran defectos: pagan ' + pide + ' puntos de virtudes (dos por punto) y las virtudes valen ' + v + sin + '.'; }
    if (!K.libre) { msg += ' Falta elegir la Virtud gratuita (debajo de las filas).'; if (st === 'ok') st = 'under'; }
    return Object.assign(b, { st: st, msg: msg });
  }
  /* las reglas de la pestaña: las de «Reinos de Poder: Feérico», cap. III, para cada papel */
  const reglasVD = () => cuadroReglas([
    ['pnj', 'Personaje no jugador', ['No tiene que equilibrar sus Virtudes y Defectos.', 'Puede tener más Simulaciones que un personaje recién creado.']],
    ['companero', 'Compañero', ['Hasta 10 puntos de Virtudes, equilibradas con los mismos puntos de Defectos.']],
    ['magus', 'Magus', ['Una Virtud gratis (se elige debajo de las filas).', 'Luego hasta 20 puntos de Virtudes, pagadas con Defectos: dos puntos de Virtud por cada punto de Defecto.', 'Hasta 10 puntos de Defectos.']]],
    cr.papel,
    'Cuentan todas las de la creación: la forma, la cognición, la interacción social, los tabúes, el ritmo de las Simulaciones, las del Tamaño y las feéricas de la lista, que se eligen en su sitio. Hasta tres Defectos de Personalidad Menores y uno Mayor. Sin El Don, Virtudes o Defectos de la magia Hermética ni poderes sobrenaturales de los reinos Divino, Infernal o Mágico; sin Virtudes de Estatus Social humano (las sustituye la Interacción social) ni las de una educación o crianza humana; las ligadas a lo Divino o lo Infernal, solo tras hablarlo con la compañía.');

  /* ---------------------------------------------------------------- 3. Simulaciones */
  function pSimulaciones() {
    const rit = F.RITMOS_F.find(x => x[0] === cr.ritmo) || F.RITMOS_F[0];
    return h('div', null, [
      nota('Los seres feéricos no tienen Habilidades sino Simulaciones: imitan con su glamour lo que hacen los humanos. Se compran como la experiencia de las Habilidades (5 puntos el nivel 1, 15 el 2, 30 el 3, 50 el 4…) y no necesitan Virtudes; si su forma tiene Habilidades propias, se compran primero.'),
      bloque('Cómo suben sus Simulaciones', [lista(F.RITMOS_F.map(x => [x[0], x[0] + ' (' + (x[1] === 'G' ? 'gratuita' : (x[1] === 'D' ? 'Defecto Menor' : x[2] === 3 ? 'Virtud Mayor' : 'Virtud Menor')) + ', multiplicador ' + x[3] + ')']), () => cr.ritmo, v => { cr.ritmo = v; }, 'Ritmo de las Simulaciones', true),
        ...parrafos(texto1(rit[0]))]),
      lab('Edad media de los magi de la saga', numero(() => cr.edad, v => { cr.edad = v; }, 'Edad media de los magi', 4.5, { min: '5' })),
      vivo(K => [h('b', { text: 'Puntos de Simulación: ' + K.ptsSim }), ' = ' + K.mult + ' × (' + Math.trunc(nv(cr.edad)) + ' − 5) + 120' + (K.vf.some(x => x.k === 'Recién Nacido') ? ' − 50 por cada Recién Nacido' : '') + '; gastados ' + K.simGasto + '. Con magi de 21 años y el multiplicador 15, 360.']),
      bloque('Simulaciones', [nota(AYUDA_HAB), ...bloqueHab({ lista: cr.sim, cambio: marca, pj: () => Object.assign(comoPj(cr), { hab: cr.sim }), fx: () => efectosHab(cr), libre: true })]),
      nota('Pelea da los ataques de sus armas naturales. La Simulación de Penetración se suma a la Penetración de todos sus poderes. Atención con Visión Feérica, Lenguaje Feérico si tiene esa Virtud, Encanto, Engañar, Sigilo… Las de un personaje no jugador no tienen tope.'),
      sig('poderes')]);
  }

  /* ---------------------------------------------------------------- 4. Poderes */
  function pPoderes() {
    const caja = h('div');
    const dib = () => {
      caja.replaceChildren(...(cr.poderes.length ? [cabeceraPoder('Const.', 'Tipo')] : [nota('Todavía ningún poder.')]), ...cr.poderes.map((p, i) => {
        const t = F.TIPOS_PODER_F[p.tipo] ? p.tipo : 'mayor';
        return filaPoder(p, { cambia: marca, quita: () => { cr.poderes.splice(i, 1); sucio(); dib(); refresca(); },
          chico: ['Const.', ['mayor', 'menor', 'personal'].includes(t) ? h('input', { type: 'checkbox', checked: !!p.cons, title: 'Constante: duración Solar, se activa solo al amanecer y al anochecer (+1 magnitud)', 'aria-label': 'Constante (+1 magnitud)', onchange: ev => { p.cons = ev.target.checked; marca(); } }) : h('span', { text: '—' })],
          ancho: ['Tipo', sel(F.TIPOS_PODER_F_ORDEN.map(x => [x, F.TIPOS_PODER_F[x].n]), t, v => { p.tipo = v; sucio(); dib(); refresca(); }, { 'aria-label': 'Tipo de poder' })],
          extra: [h('div', { class: 'rep-row' }, [lab('Puntos Intrincados: +Iniciativa', numero(() => p.mIni, v => { p.mIni = v; }, 'Puntos Intrincados en Iniciativa', 4)),
            t === 'focus' ? lab('+5 al nivel máximo', numero(() => p.mFoc, v => { p.mFoc = v; }, 'Puntos Intrincados en nivel máximo', 4)) : lab('−coste', numero(() => p.mCoste, v => { p.mCoste = v; }, 'Puntos Intrincados en coste', 4))])],
          calc: vivo(K => {
            const r = K.poderes[i];
            if (!r) return '';
            return 'Nivel ' + r.niveles + ' (magnitud ' + r.mag + ') · ' + (r.tipo === 'focus' ? 'coste: la magnitud del efecto (hasta ' + r.coste + '), nivel máximo ' + r.maximo
              : 'coste ' + r.coste + (r.coste !== r.costeBase ? ' (' + r.costeBase + ' sin Puntos Intrincados)' : '')) + ' · Iniciativa ' + sgn(r.ini) + ' · Penetración ' + (r.pen < 0 ? '−' + Math.abs(r.pen) : r.pen) +
              (r.tipo === 'ritual' ? ' · al usarlo resta ' + r.coste + ' de la Puntuación de Poder (vuelve muy despacio)' : '') + '.';
          }) });
      }));
    };
    dib();
    const aMano = () => { cr.poderes.push({ n: '', tipo: F.TIPOS_PODER_F_ORDEN.find(t => ctx.K().nivelesDe[t]) || 'mayor', nivel: 10, cons: false, mIni: 0, mCoste: 0, mFoc: 0, tec: '', forma: '', alc: '', dur: '', obj: '', desc: '' }); sucio(); dib(); refresca(); };
    /* un hechizo como poder: un efecto ritual es un Poder Ritual; uno de Alcance Personal, Personal si tiene esa Virtud; los demás, Mayor o Menor
       (o Focus en Poder, si es el único que tiene) */
    const aPoder = hz => { const K = ctx.K(); return { tipo: hz.rit ? 'ritual' : hz.alc === 'Personal' && K.nivelesDe.personal ? 'personal' : ['mayor', 'menor', 'focus'].find(t => K.nivelesDe[t]) || 'mayor',
      cons: false, mIni: 0, mCoste: 0, mFoc: 0 }; };
    const SEC = [['ritual', 'Poderes Rituales'], ['mayor', 'Poderes Mayores y Menores (diseñados como Mayores)'], ['focus', 'Focus en Poder'], ['personal', 'Poderes Personales']];
    const catalogo = h('details', { class: 'cr-card' }, [h('summary', null, [h('b', { text: 'Catálogo de poderes feéricos (del libro)' })]),
      ...SEC.map(([s, tit]) => h('details', null, [h('summary', null, [h('b', { text: tit })]), s === 'mayor' ? nota(TEXTOS_F.mayoresmenores) : s === 'focus' ? nota(TEXTOS_F.focus) : s === 'personal' ? nota(TEXTOS_F.personales) : null,
        ...PODERES_F.filter(e => e.sec === s).map(e => h('details', null, [h('summary', null, e.n + (e.costeTxt ? ' · ' + e.costeTxt : '') + (e.cons ? ', constante' : e.ini != null ? ', Ini Rap ' + (e.ini ? (e.ini > 0 ? '+ ' : '− ') + Math.abs(e.ini) : '') : '') + (e.forma ? ', ' + e.forma : '')),
          ...parrafos(e.t), h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { cr.poderes.push(F.poderDeCatalogo(e)); sucio(); dib(); refresca(); toast('Añadido: ' + e.n + '. Cambia su tipo si no tiene esa Virtud.'); } }, 'Añadir este poder')])]))].filter(Boolean)))]);
    // sin la Cualidad (o la Virtud) que da poderes no sale nada de los poderes, salvo los que ya tenga (para quitarlos)
    const conPoder = z => { const f = () => { z.hidden = !(cr.poderes.length || !ctx.K() || F.TIPOS_PODER_F_ORDEN.some(t => ctx.K().nivelesDe[t])); }; registra(f); return z; };
    return h('div', null, [
      vivo(K => {
        const l = F.TIPOS_PODER_F_ORDEN.filter(t => K.nivelesDe[t]).map(t => F.TIPOS_PODER_F[t].n + ': ' + K.nivelesDe[t] + ' niveles (usados ' + K.usados[t] + ')');
        if (!l.length) return 'No tiene ninguna Virtud de poder: elígelas en «Poder y Virtudes» (Focus en Poder, Poder Mayor y Poder Ritual son Mayores; Poder Menor y Personal, Menores).';
        const de = F.TIPOS_PODER_F_ORDEN.filter(t => K.intDe[t]).map(t => K.intDe[t] + ' de niveles sobrantes de los ' + F.PLURAL_F[t]);
        if (K.general) de.push(sgn(K.general) + ' de ' + (K.general > 0 ? 'Poderes Incrementados' : 'Poder Reducido'));
        return l.join(' · ') + '. Cada 5 niveles sobrantes dan 1 Punto Intrincado. Puntos Intrincados: ' + K.intTotal + (de.length ? ' (' + de.join(', ') + ')' : '') + '; gastados ' + K.intGasto + '.';
      }),
      conPoder(h('div', null, [
      caja,
      h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: aMano }, 'Añadir un poder')]),
      botonesPoderHz({ lista: cr.poderes, aPoder: aPoder, aMano: aMano, cambia: () => { sucio(); dib(); refresca(); },
        niveles: () => { const K = ctx.K(); return { gasto: F.TIPOS_PODER_F_ORDEN.reduce((s, t) => s + (K.usados[t] || 0), 0), pres: F.TIPOS_PODER_F_ORDEN.reduce((s, t) => s + (K.nivelesDe[t] || 0), 0) }; } }),
      nota(AYUDA_HZ),
      catalogo,
      mini(['Virtud', 'Niveles', 'Valor', 'Efecto', 'Coste de Poder', 'Iniciativa'], F.TIPOS_PODER_F_ORDEN.map(t => { const x = F.TIPOS_PODER_F[t]; return [x.n, x.niveles, x.valor, x.efecto, x.costeTxt, x.iniTxt]; }), 'Virtudes de poder feérico'),
      nota('La mitad de la magnitud se redondea hacia arriba. Los Poderes Rituales son como poco de nivel 20; un efecto de nivel superior a 50 (o que rompa los límites Herméticos) tiene que ser Ritual. Un Poder Mayor, Menor o Personal puede ser constante: duración Solar, se activa solo al amanecer y al anochecer, y cuesta una magnitud más. Un Poder Personal tiene Alcance Personal. Penetración = Poder − 5 × coste + Simulación de Penetración.'),
      h('details', null, [h('summary', null, 'Puntos Intrincados'), ...parrafos(TEXTOS_F.intrincados), nota('Poder Reducido quita 5 Puntos Intrincados: ponlos en negativo (cada uno sube 1 el coste o baja 1 la Iniciativa de un poder); el coste no puede pasar de la Puntuación de Poder.')]),
      h('details', null, [h('summary', null, 'Pasar un Poder Mayor del catálogo a Menor'), ...parrafos(TEXTOS_F.conversion)]),
      ])),
      sig('final')]);
  }

  /* ---------------------------------------------------------------- 5. Toques finales */
  const ataquesDe = K => {
    const pelea = K.habilidades.find(x => /^pelea$/i.test(x.n)), tiene = (k, a) => K.vf.filter(x => x.k === k && limpio(x.o).toLowerCase() === a.toLowerCase()).length;
    const mana = K.vf.some(x => x.k === 'Maña en Simulación' && /^pelea$/i.test(limpio(x.o))) ? 2 : 0;
    return cr.armas.map(a => {
      const at = ataqueNatural({ rap: K.car.Rapidez, des: K.car.Destreza, fue: K.car.Fuerza }, pelea ? pelea.v : 0, !!(pelea && pelea.esp && pelea.esp.toLowerCase() === a.toLowerCase()), a);
      if (!at) return null;
      at.ini += 3 * tiene('Iniciativa Mejorada', a);
      if (at.ini > 0) at.ini = Math.max(0, at.ini - 3 * tiene('Iniciativa Reducida', a));
      if (at.dan != null && at.dan > 0) at.dan = Math.max(0, at.dan - 2 * tiene('Daño Reducido', a));
      if (mana) { if (at.ata != null) at.ata += mana; at.def += mana; }
      if (tiene('Daño Mejorado', a)) at.n += ' (Daño Mejorado: hasta +5 más)';
      return at;
    }).filter(Boolean);
  };
  function pFinal() {
    const [rCuerpo, rMas] = filas(cr.rasgos, { n: '', v: 0 }, [['n', 'Travieso, Orgulloso…', 't', 14], ['v', 'Valor', 'n', 4]]);
    const armas = h('div', { class: 'fld-row', style: 'flex-wrap:wrap' }, ARMAS_NOMBRES.map(a => h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: cr.armas.includes(a), onchange: ev => { cr.armas = cr.armas.filter(x => x !== a); if (ev.target.checked) cr.armas.push(a); marca(); } }), ' ' + a])));
    const tieneV = k => ctx.K().vf.some(x => x.k === k);
    return h('div', null, [
      bloque('Rasgos de Personalidad', [rCuerpo, rMas, nota('Los de su papel en las historias.')]),
      bloque('Confianza', [nota(TEXTOS_F.confianza),
        tieneV('Reputación como Confianza') ? lab('Su Reputación más alta (Reputación como Confianza: tantos puntos falsos de Confianza, que gasta de uno en uno en tiradas que apoyen una Reputación)', numero(() => cr.repMax, v => { cr.repMax = v; }, 'Reputación más alta', 4, { min: '0' })) : null]),
      field('Reputaciones', texto(() => cr.reputaciones, v => { cr.reputaciones = v; }, 'Dama del lago 3 (local)', 24)),
      bloque('Combate', [nota('Armas naturales (con la Simulación de Pelea; las armas de su glamour van en el Equipo de la ficha):'), armas,
        lab('Aguante de más (Duro, armadura de glamour…)', numero(() => cr.aguanteExtra, v => { cr.aguanteExtra = v; }, 'Aguante de más', 4)),
        vivo(K => { const l = ataquesDe(K); return l.length ? mini(['Ataque', 'Ini', 'Atq', 'Def', 'Daño'], l.map(a => [a.n, dato(a.ini), dato(a.ata), dato(a.def), dato(a.dan)])) : nota('Sin armas naturales.'); }, 'div'),
        vivo(K => 'Aguante ' + sgn(K.aguante) + ' · Fatiga: ' + K.fatiga + ' · Heridas (Tamaño ' + sgn(K.tam) + '): ' + heridasTxt(K.tam) + '. Su cuerpo se regenera: tarda la Puntuación de Poder en meses, o el Poder entre el aura (con la Tabla de Interacción de Reinos) en meses, lo que sea antes.')]),
      bloque('Vis', [vivo(K => (K.vis ? K.vis + (K.vis === 1 ? ' peón' : ' peones') + ' de vis ' + (cr.forma || '') : 'Sin vis') + ' (la Puntuación de Poder entre 5, redondeando hacia arriba): su ancla espiritual, lo que cazan los magos si su cuerpo es destruido' + (K.vf.some(x => x.k === 'Vis Externa') ? '; con Vis Externa reside en un Atrezzo de su papel' : '') + '.'),
        texto(() => cr.visDonde, v => { cr.visDonde = v; }, 'Dónde está: en una máscara, en una lechuza muerta…', 24)]),
      bloque('Recuperación del Poder', [vivo(K => {
        const l = [K.rec.txt];
        if (K.vf.some(x => x.k === 'El Festín de los Fae')) l.push('El Festín de los Fae: 5 Puntos de Poder por un sacrificio, una vez al día.');
        if (K.vf.some(x => x.k === 'El Festín de los Muertos')) l.push('El Festín de los Muertos: 2 Puntos de Poder por cada nivel de Fatiga duradera o herida Media que cause.');
        if (K.vf.some(x => x.k === 'Poder Restringido')) l.push('Poder Restringido: mientras duran sus condiciones no gasta ni recupera Puntos de Poder.');
        return l.map(nota);
      }, 'div')]),
      field('Apariencia', area(() => cr.apariencia, v => { cr.apariencia = v; }, 'Cómo se muestra y qué papel juega')),
      nota('Equipo y Atrezzos, en la ficha de la criatura.')]);
  }

  /* ---------------------------------------------------------------- lo creado, en forma de ficha */
  function aFicha() {
    const K = calcula(cr), forma = cr.forma || '';
    const partes = ['Ser feérico (' + (F.PAPELES_F.find(x => x[0] === cr.papel) || F.PAPELES_F[1])[1].toLowerCase() + '). Virtudes y Defectos: ' + K.lista.map(x => x.n + (x.d === 'G' ? '' : ' (' + VALOR_N[x.d] + (x.v === 3 ? ' Mayor' : ' Menor') + ')')).join(', ') + '.'];
    partes.push('Sus Habilidades son Simulaciones. Sin Confianza' + (K.vf.some(x => x.k === 'Reputación como Confianza') ? ' (Reputación como Confianza: ' + Math.max(0, Math.trunc(nv(cr.repMax))) + ' puntos falsos, de uno en uno, en tiradas que apoyen una Reputación)' : '') + '.');
    if (K.lugar != null) partes.push('Poder ' + K.lugar + ' en su Tiempo o Lugar de Poder.');
    partes.push(K.rec.txt);
    const poderes = K.poderes.filter(p => limpio(p.n)).map(p => {
      const T = F.TIPOS_PODER_F[p.tipo], dis = disenoP(p);
      return { n: limpio(p.n), coste: p.coste, ini: p.ini, forma: p.forma || forma, ...fichaPoder(p, T.n + (p.cons ? ', constante' : '')),
        desc: [descFicha(Object.assign({}, p, { tec: '', dis: '' })), (dis ? dis + '. ' : '') + T.n + ' de nivel ' + p.niveles + (p.cons ? ', constante' : '') + '.', p.tipo === 'focus' ? 'Cuesta la magnitud del efecto (hasta ' + p.coste + '); nivel máximo ' + p.maximo + '.' : '', p.tipo === 'ritual' ? 'Al usarlo resta su coste de la Puntuación de Poder.' : ''].filter(Boolean).join(' ') };
    });
    const repConf = K.vf.some(x => x.k === 'Reputación como Confianza') && Math.trunc(nv(cr.repMax)) > 0;
    return { origen: 'reglas', nombre: limpio(cr.nombre), concepto: limpio(cr.concepto), tam: K.tam, car: K.car,
      c: { reino: 'feerica', poder: K.poder, forma: forma, animal: !cr.intel, edad: '', confianza: repConf ? '1 (' + Math.trunc(nv(cr.repMax)) + ')' : '', ferocidad: '',
        aguante: K.aguante, fatiga: K.fatiga, ataques: ataquesDe(K), habilidades: K.habilidades, poderes: poderes, cualidades: partes.join(' '),
        rasgos: (cr.rasgos || []).filter(r => limpio(r.n)).map(r => limpio(r.n) + ' ' + sgn(nv(r.v))).join(', '), reputaciones: limpio(cr.reputaciones),
        vis: K.vis ? K.vis + (K.vis === 1 ? ' peón' : ' peones') + ' de vis ' + forma + (limpio(cr.visDonde) ? ', ' + limpio(cr.visDonde) : '') : '',
        apariencia: limpio(cr.apariencia), penBono: K.penetracion, crea: copia(cr) } };
  }

  return { calcula: calcula, aFicha: aFicha, fuente: FUENTE_F, titulo: rehacer => (rehacer ? 'Rehacer ser feérico' : 'Crear ser feérico'),
    lineas: K => [lineaPuntos('concepto', 'Características', 'Car.', K.ptsCar, K.presCar, 'puntos'),
      lineaDato('virtudes', 'Poder Feérico', 'Poder', String(K.poder), '5 más lo que den sus Virtudes'),
      lineaVD(balanceVD(), 'virtudes'),
      cr.papel === 'pnj' && K.simGasto > K.ptsSim ? lineaDato('simulaciones', 'Simulaciones', 'Sim.', K.simGasto + ' de ' + K.ptsSim + ' puntos', 'un personaje no jugador puede tener más', K.simGasto + '/' + K.ptsSim)
        : lineaPuntos('simulaciones', 'Simulaciones', 'Sim.', K.simGasto, K.ptsSim, 'puntos'),
      lineaPuntos('poderes', 'Puntos Intrincados', 'Intr.', K.intGasto, K.intTotal, 'puntos')],
    resumen: K => 'Poder Feérico ' + K.poder + (cr.forma ? ' (' + cr.forma + ')' : '') + ' · Virtudes ' + K.pv + ', Defectos ' + K.pd + ' · Simulaciones: ' + K.simGasto + ' de ' + K.ptsSim + ' · Puntos Intrincados: ' + K.intGasto + ' de ' + K.intTotal,
    paneles: [['concepto', 'Concepto y forma', pConcepto], ['virtudes', 'Poder y Virtudes', pVirtudes], ['simulaciones', 'Simulaciones', pSimulaciones], ['poderes', 'Poderes', pPoderes], ['final', 'Toques finales', pFinal]] };
}
