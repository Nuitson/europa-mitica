/* La Casa Bonisagus: la página (#bonisagus, #bonisagus--<id>) con las reglas del capítulo 1 de «Casas de Hermes: Castas» (pp. 4-37):
   una pestaña por tema (la Investigación Original, los pliegues de la Parma Magica, el Prestigio de la Casa, los folios, la Intriga,
   el cifrado de Trianoma, los Hechizos Alineados a un Reino, las Parmulae, la Magia Icónica, la Investigación Ininterrumpida, los
   Círculos Interiores, el Primus y los Buscadores, y las Virtudes y Defectos usuales), con su texto entero, sus tablas y una calculadora
   de sus tiradas. El texto está en data/bonisagus.json (lo hace herramientas/bonisagus_castas.py).
   Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones), con licencia CC BY-SA 4.0. */
import { h } from '../base.js';
import { page } from '../views.js';
import { stress } from './aura.js';
import { filaExtra } from './labregla.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';
import { PLIEGUES, parmaDe } from './resistencia.js';
import { anotaTirada } from './registrotiradas.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/bonisagus.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const simple = () => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % 10; };
const vsFd = (fd, ok, mal) => t => (t > fd ? ok : mal);
const tablaDeSec = (sec, titulo) => { const b = sec.bloques.find(x => x.tabla && x.tabla.t === titulo); return b ? b.tabla : null; };

/* ---------- Investigación Original: un seguimiento de los descubrimientos estabilizados, guardado en este navegador */
const CLAVE = 'em-bonisagus-descubrimientos';
const leeDesc = () => { try { const l = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
const guardaDesc = l => { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch (e) { /* sin almacenamiento */ } };
function seguimiento() {
  const AVANCES = [[30, 'Avance Menor'], [45, 'Avance Mayor'], [60, 'Avance Hermético']];
  let lista = leeDesc(), tipo = 0, ver = false;
  const salida = h('div', { 'aria-live': 'polite' }), mag = h('input', { type: 'number', inputmode: 'numeric', min: '1', value: '1', style: 'width:5em', 'aria-label': 'Magnitud del hechizo o del efecto' });
  const nom = h('input', { type: 'text', placeholder: 'Nombre (opcional)', style: 'width:14em', 'aria-label': 'Nombre del descubrimiento' });
  const sel = h('select', { 'aria-label': 'Tipo de Avance' }, AVANCES.map((a, i) => h('option', { value: String(i) }, a[1])));
  const chk = h('input', { type: 'checkbox', 'aria-label': 'Mostrar el objetivo' });
  const pinta = () => {
    const total = lista.reduce((a, x) => a + x.m, 0), obj = AVANCES[tipo][0];
    salida.replaceChildren(h('p', null, [h('b', { text: 'Puntos de Avance: ' }), String(total) + (ver ? ' de ' + obj + ' (' + AVANCES[tipo][1] + (total >= obj ? ': ¡conseguido!' : ', faltan ' + (obj - total)) + ')' : '')]),
      lista.length ? h('ul', { class: 'ef-list' }, lista.map((x, i) => h('li', null, [x.n ? x.n + ': ' : 'Descubrimiento: ', String(x.m) + (x.m === 1 ? ' punto' : ' puntos') + ' ',
        h('button', { type: 'button', class: 'btn ghost', 'aria-label': 'Quitar', onclick: () => { lista.splice(i, 1); guardaDesc(lista); pinta(); } }, 'Quitar')]))) : h('p', { class: 'note', text: 'Aún no hay descubrimientos estabilizados.' }));
  };
  const añade = h('button', { type: 'button', class: 'btn', onclick: () => { const m = Math.max(1, Math.round(Number(mag.value) || 0)); lista.push({ m: m, n: nom.value.trim() }); nom.value = ''; guardaDesc(lista); pinta(); } }, 'Añadir descubrimiento estabilizado');
  sel.addEventListener('change', () => { tipo = Number(sel.value); pinta(); });
  chk.addEventListener('change', () => { ver = chk.checked; pinta(); });
  pinta();
  return h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'Seguimiento de los descubrimientos estabilizados' }),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0;align-items:center' }, [h('label', { class: 'fh' }, ['Magnitud ', mag]), h('label', { class: 'fh' }, [nom]), añade]),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0;align-items:center' }, [h('label', { class: 'fh' }, ['Avance que se busca ', sel]),
      h('label', { class: 'fh' }, [chk, ' Mostrar el objetivo (el libro dice que el jugador no debe conocerlo: lo fija el narrador)'])]), salida,
    h('p', { class: 'fh', text: 'Cada magnitud de un descubrimiento estabilizado es un punto de Avance. 30 puntos para un Avance Menor, 45 para uno Mayor y 60 para uno Hermético, según el libro; el narrador fija el número exacto. Se guarda solo en este navegador.' })]);
}
function estabilizar() {
  const mag = h('input', { type: 'number', inputmode: 'numeric', min: '1', value: '1', style: 'width:5em', 'aria-label': 'Magnitud del descubrimiento estabilizado' }), out = h('p', { 'aria-live': 'polite' });
  const tira = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
    const m = Math.max(1, Math.round(Number(mag.value) || 0)), d = simple(), g = Math.max(0, m - d);
    anotaTirada({ n: 'Dado simple (Bonisagus)', tipo: 'simple', dados: [d || 10], total: d });
    out.textContent = 'Dado simple: ' + d + '. Puntos de Avance: ' + m + '. Puntos de Informidad ganados: ' + g + (g > 2 ? ' (más de 2: tira para evitar el Crepúsculo)' : '') + '.';
  } }, 'Estabilizar (tirar el dado simple)');
  return h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'Estabilizar un descubrimiento: Puntos de Informidad' }),
    h('label', { class: 'fh' }, ['Magnitud del descubrimiento estabilizado ', mag]), h('div', { class: 'actions' }, tira), out,
    h('p', { class: 'fh', text: 'Puntos de Informidad ganados: la Magnitud del Descubrimiento Estabilizado menos un dado simple.' })]);
}

/* ---------- los pliegues de la Parma Magica */
/* ---------- las calculadoras de cada sección */
const CALC = {
  investigacion: () => [
    calc('Experimentar con una investigación original: la tirada de Resultados Extraordinarios', [{ k: 'tm', l: 'Teoría Mágica (con la Maña)' }, { k: 'ries', l: 'Modificador de Riesgo', op: [[1, '+1'], [2, '+2'], [3, '+3']] },
      { k: 'aura', l: 'Aura mágica (nivel)' }], v => {
      const max = Math.min(3, Math.max(1, Math.ceil(v.tm / 5))), r = Math.min(Number(v.ries), max);
      return { base: 0, pifia: 1 + r + Math.max(0, v.aura), res: t => {
        const f = filaExtra(t, false), d = Math.abs(t - 10);
        return 'Resultado en la tabla: ' + t + ' (' + f.n + ').' + (f.k === 'desc' ? ' ¡Descubrimiento!' : d <= r ? ' Con tu Modificador de Riesgo (' + (t < 10 ? 'sumando ' : 'restando ') + d + ') lo llevas a 10: ¡Descubrimiento!, además del resultado normal.' : ' No llega a Descubrimiento (necesitas 10).');
      }, lineas: [linea('Modificador de Riesgo máximo:', max + ' (+1 por cada 5 puntos de Teoría Mágica o fracción, hasta +3)' + (Number(v.ries) > max ? '; usas +' + r : '') + '.'),
        h('p', { class: 'fh', text: 'No se suma el Modificador de Riesgo al Total de Laboratorio: se suma o se resta (o una parte) a la tirada de estrés en la Tabla de Resultados Extraordinarios para obtener un Descubrimiento. Dados de pifia: 1 + el Modificador de Riesgo + el aura mágica.' })] };
    }),
    estabilizar(), seguimiento()],
  pliegues: () => [
    calc('Resistencia Mágica con un pliegue de la Parma Magica', [{ k: 'p', l: 'Parma Magica' }, { k: 'pl', l: 'Pliegue', op: PLIEGUES }, { k: 'b', l: 'Bono por Forma (contra el hechizo)' },
      { k: 'a', l: 'Arte elegido (solo Condensa)' }, { k: 'pen', l: 'Penetración ya resistida (solo Ablativa)' }], v => {
      const k = v.pl, p = Math.max(0, v.p), base = 5 * parmaDe(k, p) + v.b, ls = [];
      if (k === 'condensa') {
        const contra = 5 * 2 * p + v.b, otras = 5 * Math.ceil(p / 2) + v.b;
        ls.push(linea('Contra la Forma elegida:', contra + ' (Parma ' + 2 * p + ' × 5 + bono por Forma).'), linea('Contra las demás Formas:', otras + ' (Parma ' + Math.ceil(p / 2) + ' × 5 + bono por Forma).'));
        if (v.a < 2 * p) ls.push(h('p', { class: 'warn', text: 'El magus debe tener en el Arte que escoja al menos el doble de su puntuación en Parma Magica (' + 2 * p + ').' }));
      } else if (k === 'custodia') {
        ls.push(linea('Resistencia Mágica:', v.b + ' (no protege contra la magia: solo cuenta el bono por Forma).'), linea('Defensa en combate:', '+' + 2 * p + ' (dos veces la Parma Magica, a cualquier Total de Defensa).'));
      } else {
        const r = k === 'ablativa' ? Math.max(0, base - v.pen) : base;
        ls.push(linea('Resistencia Mágica:', r + ' (Parma ' + parmaDe(k, p) + ' × 5' + (v.b ? ' + ' + v.b + ' por Forma' : '') + (k === 'ablativa' && v.pen ? ' − ' + v.pen + ' de Penetración resistida' : '') + ').'));
        if (k === 'ablativa') ls.push(h('p', { class: 'fh', text: 'Tarda diez minutos en ejecutarse. Cada hechizo resistido resta su Total de Penetración a la Resistencia.' }));
        if (k === 'absorbea') ls.push(h('p', { class: 'fh', text: 'Un hechizo resistido se mantiene un asalto: con una tirada de Vitalidad + Penetración que supere su Total de Penetración, suma la mitad (o todo, si es de la misma Técnica y Forma) al Total de Lanzamiento del siguiente hechizo.' }));
        if (k === 'restricta') ls.push(h('p', { class: 'fh', text: 'Protege al magus y al objetivo que toca; tarda dos minutos. La Parma Magica se reduce en 3 (nunca por debajo de 0).' }));
      }
      return { base: null, lineas: ls };
    }, 'Se cambia siempre la Parma Magica original (redondeando hacia arriba) antes de multiplicarla por 5 y de añadir los bonos por Forma; una Parma reducida nunca baja de 0. Un magus puede conocer tantos pliegues como su puntuación en Parma Magica.')],
  prestigio: () => {
    const ACT = [['tractatus', 'Escribir un tractatus de un Arte (Calidad/2)', v => v / 2], ['summa', 'Escribir una summa de un Arte (Nivel/2)', v => v / 2], ['hechizo', 'Inventar un hechizo original (1 × magnitud)', v => v],
      ['exp', 'Inventar un hechizo original experimentando (2 × magnitud)', v => 2 * v], ['talisman', 'Crear un Talismán (2)', () => 2], ['familiar', 'Vincular un familiar (Poder Mágico/5)', v => v / 5],
      ['aprendiz', 'Entrenar un aprendiz (3)', () => 3], ['ayuda', 'Ayudar a un magus de mayor rango en el laboratorio (1 × proyecto)', v => v], ['estab', 'Estabilizar un Avance (3 × magnitud del efecto)', v => 3 * v],
      ['menor', 'Lograr un Avance Menor (15)', () => 15], ['mayor', 'Lograr un Avance Mayor (30)', () => 30]];
    const TIT = ['sin rango (acaba de jurar el Código)', 'Boukoloi', 'Daduchos', 'Cannophori', 'Dendrophori'], TOT = [5, 15, 30, 50];
    return [calc('Puntos de Prestigio de la Casa', [{ k: 'act', l: 'Actividad', op: ACT.map((a, i) => [i, a[1]]) }, { k: 'v', l: 'Calidad, nivel, magnitud, Poder o proyectos' },
      { k: 'fol', l: 'Incluido en un folio (el doble)', chk: true }, { k: 'tot', l: 'Puntos que ya tienes' }], v => {
      const a = ACT[Number(v.act)], g = a[2](v.v) * (v.fol ? 2 : 1), tot = v.tot + g, n = TOT.filter(x => tot >= x).length;
      return { base: null, lineas: [linea('Puntos ganados:', dec(g) + (v.fol ? ' (el doble, por estar en un folio)' : '') + '. Total: ' + dec(tot) + '.'),
        linea('Puntuación de Prestigio:', (n ? n + ' (' + TIT[n] + ')' : 'ninguna todavía (' + TIT[0] + ')') + (n < 4 ? '; faltan ' + dec(TOT[n] - tot) + ' puntos para el siguiente nivel.' : '.')),
        h('p', { class: 'fh', text: 'Cada punto ganado tarda un año en extenderse de boca en boca. El libro no dice cómo redondear las fracciones.' })] };
    }), calc('Encontrar un aprendiz con el Prestigio de la Casa', [{ k: 'per', l: 'Percepción' }, { k: 'pre', l: 'Puntuación de Prestigio de la Casa' }], v => {
      const base = v.per + v.pre;
      return { base: base, pifia: 1, res: t => (t >= 12 ? 'Encuentras uno, como dictan las reglas.' : t >= 8 ? 'Sigues encontrándolo, pero se lo reclamas a otro magus, como te corresponde por derecho.' : 'Fallas por 5 o más: te enemistas con el magus y necesitará algún tipo de compensación.'),
        lineas: [linea('Total sin el dado:', base + ' contra 12 (Percepción + dado de estrés + Prestigio de la Casa).'), h('p', { class: 'fh', text: 'Si fallas la tirada, lo sigues encontrando pero se lo reclamas a otro magus; si fallas por 5 o más, te enemistas con él; si pifias, ganas el Defecto Mayor de Historia: Enemigos.' })] };
    })];
  },
  folios: () => [
    calc('Crear un folio', [{ k: 'tm', l: 'Suma de la Teoría Mágica de los cinco Colentes' }, { k: 'esc', l: 'Profesión: Escriba de un Colens' }], v => ({ base: null, lineas: [
      linea('Magnitudes que caben en el folio:', v.tm + ' (Textos de Laboratorio o Calidades de tractatus).'),
      linea('Un Colens copia:', 12 * Math.max(0, v.esc) + ' magnitudes de Textos de Laboratorio (12 por cada punto de Profesión: Escriba).')] })),
    calc('Copiar un folio', [{ k: 'tm', l: 'Suma de la Teoría Mágica de los Colentes que lo crearon' }, { k: 'esc', l: 'Profesión: Escriba del escriba' }, { k: 'ra', l: 'Copiarlo rápidamente', chk: true }], v => {
      const ppe = v.ra ? 18 + 3 * v.esc : 6 + v.esc, est = ppe > 0 ? Math.max(1, Math.ceil(v.tm / ppe)) : 0;
      return { base: null, lineas: [linea('Puntos por estación:', ppe + (v.ra ? ' (18 + 3 × Escriba)' : ' (6 + Escriba)') + '.'), linea('Estaciones:', est + ' (hasta ' + v.tm + ' puntos).'),
        v.ra ? h('p', { class: 'fh', text: 'Copiar rápidamente reduce en 1 la Calidad de cada tractatus y elimina los puntos de experiencia adicionales en Conocimiento de la Orden de Hermes; los Textos de Laboratorio no se ven afectados.' }) : null].filter(Boolean) };
    })],
  intriga: sec => {
    const FD = tablaDeSec(sec, 'Resultado de Intriga');
    const DON = [[0, 'Ambos bajo la protección de una Parma Magica (0)'], [-3, 'Con El Don (−3)'], [-6, 'Con el Don Estridente (−6)']];
    return [calc('Influenciar o interrogar a un personaje no jugador', [{ k: 'car', l: 'Presencia (influenciar) o Comunicación (interrogar)' }, { k: 'int', l: 'Intriga' },
      { k: 'don', l: 'Consecuencias sociales del Don', op: DON }], v => {
      const base = v.car + v.int + Number(v.don);
      return { base: base, pifia: 1, res: t => {
        const n = [6, 9, 12, 15].filter(x => t >= x);
        return n.length ? 'Supera el Factor de Dificultad de ' + n[n.length - 1] + '+ (ver la tabla).' : 'No llega al Factor de Dificultad de 6+.';
      }, lineas: [linea('Total sin el dado:', base + ' (siempre de estrés: es una tirada sospechosa y traicionera).')] };
    }), calc('Intriga enfrentada', [{ k: 'car', l: 'Presencia' }, { k: 'int', l: 'Intriga' }, { k: 'don', l: 'Consecuencias sociales del Don', op: DON }, { k: 'rival', l: 'Total del objetivo (Comunicación + Intriga o Embaucar + dado)' }], v => {
      const base = v.car + v.int + Number(v.don);
      return { base: base, pifia: 1, res: t => {
        const m = t - v.rival;
        if (m < 0) return 'Pierde por ' + (-m) + '.';
        const filas = FD ? FD.filas.filter(f => m >= parseInt(f[0], 10)) : [];
        return 'Gana por ' + m + (filas.length ? ': ' + filas[filas.length - 1][1] + '.' : ' (menos de 3: no llega a ningún resultado de la tabla).');
      }, lineas: [linea('Total sin el dado:', base + ' contra el total del objetivo (' + v.rival + ').')] };
    })];
  },
  cifrado: () => [calc('Descifrar una nota secreta de los Trianomae', [{ k: 'int', l: 'Inteligencia' }, { k: 'lat', l: 'Latín' }, { k: 'com', l: 'Comunicación del autor' }, { k: 'intr', l: 'Intriga del autor' },
    { k: 'prev', l: 'Ya has descifrado mensajes así (+3)', chk: true }], v => {
    const base = v.int + v.lat + (v.prev ? 3 : 0), fd = 6 + v.com + v.intr;
    return { base: base, pifia: 1, res: vsFd(fd, 'La descifras (el trabajo lleva un día).', 'No la descifras.'), lineas: [linea('Total sin el dado:', base + ' contra ' + fd + ' (6 + Comunicación + Intriga del autor); hace falta superarlo.')] };
  })],
  ininterrumpida: () => [calc('Bono de la Investigación Ininterrumpida', [{ k: 'e', l: 'Estaciones continuas en el mismo proyecto' }], v => ({ base: null, lineas: [
    linea('Bono al Total de Laboratorio:', v.e >= 15 ? '+2 (quince estaciones o más).' : v.e >= 5 ? '+1 (cinco estaciones o más).' : 'ninguno todavía (con cinco estaciones, +1; con quince, +2).'),
    h('p', { class: 'fh', text: 'Cada estación continua de trabajo de laboratorio en el proyecto acumula un punto de Investigación Ininterrumpida; se pierde si cambias los objetivos de tu investigación o interrumpes tu trabajo estacional de laboratorio.' })] }))],
  alineados: () => {
    const AU = [['magica', 'Mágica'], ['divina', 'Divina'], ['feerica', 'Feérica'], ['infernal', 'Infernal']], RE = [['magico', 'Mágico'], ['feerico', 'Feérico'], ['infernal', 'Infernal']];
    const M = { magica: { magico: [0, 'Sin bono'], feerico: [.5, '+ (1/2 Aura)'], infernal: [-1, '– Aura'] }, divina: { magico: [-3, '– (3 x Aura)'], feerico: [-4, '– (4 x Aura)'], infernal: [-5, '– (5 x Aura)'] },
      feerica: { magico: [.5, '+ (1/2 Aura)'], feerico: [0, 'Sin bono'], infernal: [-1, '– Aura'] }, infernal: { magico: [-1, '– Aura'], feerico: [-2, '– (2 x Aura)'], infernal: [0, 'Sin bono'] } };
    return [calc('Lanzar un Hechizo Alineado a un Reino', [{ k: 'au', l: 'Tipo de aura', op: AU }, { k: 'n', l: 'Nivel del aura' }, { k: 're', l: 'Reino del hechizo', op: RE }, { k: 'con', l: 'Conocimiento del Reino que usaste como requisito' }, { k: 'tm', l: 'Teoría Mágica' }], v => {
      const c = M[v.au][v.re], val = c[0] * v.n;
      return { base: null, lineas: [linea('Bono al lanzar:', c[1] + (c[0] ? ' = ' + dec(val) : '') + '.'), linea('Dados de pifia:', 'se reducen en ' + Math.max(0, v.con) + ' (la puntuación en el Conocimiento del Reino).'),
        linea('Al inventarlo:', 'Teoría Mágica limitada a ' + Math.min(v.tm, Math.max(0, v.con)) + ' para el Total de Laboratorio.')] };
    })];
  },
  circulos: () => [calc('¿Ser Colens Arcanorum?', [{ k: 'n', l: 'Magi Bonisagi cannophori o de rango más alto en la saga', v: 25 }], v => ({ base: null, lineas: [
    linea('Posibilidades de ser elegido:', v.n > 0 ? dec(Math.min(100, 500 / v.n)) + ' % (5 de ' + v.n + ' monedas en la bolsa).' : 'ninguna.'),
    h('p', { class: 'fh', text: 'Normalmente, la mitad de los magi Bonisagi de una saga han alcanzado este rango o uno más alto: en una saga «normal», 25 (un 20 %).' })] }))],
  iconica: () => [
    calc('Encantar una estatuilla', [{ k: 'int', l: 'Inteligencia' }, { k: 'mi', l: 'Magia Icónica' }, { k: 'aura', l: 'Aura' }, { k: 'p', l: 'Poder imbuido', op: [[0, 'Base (9)'], [3, 'Virtud General Menor (+3)'], [6, 'Virtud Sobrenatural Menor (+6)'], ['h', 'Hechizo Hermético (+1 × magnitud)']] },
      { k: 'mag', l: 'Magnitud del hechizo' }], v => {
      const fd = 9 + (v.p === 'h' ? v.mag : Number(v.p)), base = v.int + v.mi + v.aura;
      return { base: base, pifia: 1, res: vsFd(fd - 1, 'La estatuilla queda imbuida.', 'No consigue imbuirla.'), lineas: [linea('Total sin el dado:', base + ' contra un Factor de Dificultad de ' + fd + '.')] };
    }),
    calc('Manufacturar una estatuilla', [{ k: 'des', l: 'Destreza' }, { k: 'esc', l: 'Manufactura: Escultor' }, { k: 'm', l: 'Material', op: [[6, 'Cera (6)'], [9, 'Madera (9)']] }], v => {
      const base = v.des + v.esc;
      return { base: base, pifia: v.esc ? 1 : 3, res: vsFd(Number(v.m) - 1, 'La estatuilla representa bien al objetivo.', 'Queda demasiado tosca y se pierde el tiempo invertido.'), lineas: [linea('Total sin el dado:', base + ' contra un Factor de Dificultad de ' + v.m + '.')] };
    })],
};

/* ---------- el texto del libro */
function texto(S) {
  return S.bloques.map(b => {
    if (b.h) return h('h3', { class: 'm-sub', text: b.h });
    if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
    if (b.f) return h('p', { style: 'border-left:3px solid var(--rule);padding:4px 10px;margin:8px 0' }, h('b', { text: b.f }));
    if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [h('p', null, h('b', { text: b.caja || 'Recuadro' })), ...b.p.map(x => h('p', { text: x }))]);
    if (b.tabla) return tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
    return h('p', { text: b.p });
  });
}

function viewBonisagus(k) {
  page.innerHTML = '';
  document.title = 'La Casa Bonisagus — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Bonisagus' }),
    h('p', { class: 'doc-blurb', text: 'Las reglas del capítulo 1 de «Casas de Hermes: Castas», con su texto, sus tablas y una calculadora de sus tiradas: la Investigación Original, los pliegues de la Parma Magica, el Prestigio de la Casa, los folios, la Intriga, el cifrado de Trianoma, los Hechizos Alineados a un Reino, las Parmulae, la Magia Icónica, los Círculos Interiores, el Primus y los Buscadores, y las Virtudes y Defectos usuales.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Bonisagus' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Castas, pp. ' + t.pags.replace('-', '–') + '.' }),
        c ? h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c]) : null, ...texto(t));
      if (!inicio) history.replaceState(null, '', '#bonisagus--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. La historia y las leyendas de la Casa no están: solo sus reglas.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Bonisagus (data/bonisagus.json).' })); });
}

export { viewBonisagus };
