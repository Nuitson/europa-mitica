/* La Casa Tytalus: la página (#tytalus, #tytalus--<id>) con el capítulo III de «Casas de Hermes: Societates» (pp. 101-140):
   una pestaña por tema (la filosofía del conflicto, la cultura, los debates y el aprendizaje, la intriga y las agencias, el arte del
   debate, los personajes y la magia), con su texto entero y calculadoras de los nombres tytalianos, la tirada de disfraz, la Habilidad
   Persona, los totales del debate, los votos según la fuerza del argumento, los testimonios y las propuestas.
   El texto está en data/tytalus.json (lo hace herramientas/tytalus_societates.py); los hechizos, las guías de Artes y las fichas de
   los espíritus están en sus catálogos.
   Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/tytalus.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const nota = t => h('p', { class: 'fh', text: t });
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const VOCAL = 'aeiouyáéíóú';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- los nombres tytalianos (tabla de la p. 113) */
const PREFIJOS = ['Okean', 'Kron', 'Aster', 'At', 'Hel', 'Pho', 'Per', 'Kly', 'Har', 'Bul', 'Kal', 'Tas(g)', 'Hyp', 'Iap', 'Men'];
const SUF_F = ['ia', 'is', 'ome', 'ibe', 'emis', 'ione', 'ene', 'etis', 'illia', 'iste', 'ix', 'egis', 'eppo', 'atia', 'ine'];
const SUF_M = ['noites', 'nos', 'petos', 'lios', 'las', 'ses', 'theus', 'rion', 'lus', 'cus', 'butes', 'pax', 'das', 'rates', 'krax'];
const nombre = (pre, suf, fem, dup) => {
  let p = pre.toLowerCase();
  if (fem) { if (dup && !VOCAL.includes(p.slice(-1))) p += p.slice(-1); }
  else if (!VOCAL.includes(p.slice(-1)) && !VOCAL.includes(suf[0])) p = p.slice(0, -1);
  return cap(p + suf);
};

/* ---------- el debate: modificador de ataque según las Habilidades (tabla de la p. 126) */
const ATAQUE = ['Don de Gentes', 'Intriga', 'Artes Liberales'];
const DEFENSA = ['Encanto', 'Embaucar', 'Liderazgo'];
const MOD = [[3, 0, -3], [-3, 3, 0], [0, -3, 3]];   // [defensa del oponente][ataque]
/* tabla «Argumentos ganadores» (p. 127): abstenciones y enemigos que votan a favor del ganador */
const FUERZA = [[1, 'No concluyente', 0, 0], [2, 'Acaba con ventaja', 10, 0], [3, 'Termina estando por delante', 20, 0], [4, 'Victoria clara', 30, 0], [5, 'Victoria triunfal', 40, 10],
  [6, 'Victoria crucial', 50, 20], [7, 'Victoria aplastante', 60, 30]];
const TESTIMONIOS = [['1', 'Escrito (+1)'], ['1x', 'De un mundano (+1)'], ['2', 'De un inferior: un aprendiz, un familiar, etc. (+2)'], ['3', 'De un igual: otro magus (+3)']];

/* ---------- las calculadoras de cada sección */
const CALC = {
  cultura: () => [
    calc('Nombre tytaliano', [{ k: 'x', l: 'Sexo', op: [['f', 'Femenino'], ['m', 'Masculino']] }, { k: 'p', l: 'Prefijo', op: PREFIJOS.map((x, i) => [i, x + '-']) },
      { k: 'f', l: 'Sufijo femenino', op: SUF_F.map((x, i) => [i, '-' + x]) }, { k: 'm', l: 'Sufijo masculino', op: SUF_M.map((x, i) => [i, '-' + x]) },
      { k: 'd', l: 'Duplicar la última consonante del prefijo (femenino)', chk: true, v: true }], v => {
      const fem = v.x === 'f', suf = fem ? SUF_F[v.f] : SUF_M[v.m], pre = PREFIJOS[v.p];
      const nom = pre.endsWith('(g)') ? [pre.replace('(g)', ''), pre.replace('(g)', 'g')].map(x => nombre(x, suf, fem, v.d)) : [nombre(pre, suf, fem, v.d)];
      return { base: null, lineas: [linea('Nombre:', nom.join(' o ') + '.'),
        nota(fem ? 'En los nombres femeninos se suele duplicar la última consonante del prefijo (Perrene, Helletis), aunque no siempre (Iapatia, Hypeppo, Okeanibe, Klyome): quita la marca si no queda bien.'
          : 'En los nombres masculinos se suele omitir la última consonante del prefijo si choca con la consonante inicial del sufijo (Perion, Hydas, Okealas, Klyses).')] };
    })
  ],
  intriga: () => [
    calc('Tirada de disfraz (disfraz puntual)', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'e', l: 'Embaucar', v: 3 }, { k: 'a', l: 'Cambiar de estatus social (+3)', chk: true }, { k: 'b', l: 'Cambio menor en la apariencia física (+1)', chk: true },
      { k: 'c', l: 'Cambio sustancial en la apariencia física (+3)', chk: true }, { k: 'd', l: 'Cambiar de sexo (+6)', chk: true },
      { k: 'p', l: 'Preparación', op: [[0, 'Suficiente (+0)'], [3, 'Poca preparación (+3)'], [6, 'Sin preparación (+6)']] }], v => {
      const m = (v.a ? 3 : 0) + (v.b ? 1 : 0) + (v.c ? 3 : 0) + (v.d ? 6 : 0) + Number(v.p), df = 9 + m, b = v.i + v.e;
      return { base: b, res: t => (t >= df ? 'Supera el factor de dificultad ' + df + ': el disfraz no despierta sospechas en los encuentros casuales.' : 'No llega al factor de dificultad ' + df + '.'),
        lineas: [linea('Factor de dificultad:', '9 + ' + m + ' = ' + df + '.'), linea('Tu total antes del dado:', b + ' (Inteligencia + Embaucar); necesitas ' + Math.max(0, df - b) + ' o más con el dado de estrés.'),
          nota('Lo tira el narrador en secreto. Si el disfrazado interactúa con alguien conocido, tira Presencia + Embaucar contra la Inteligencia + Don de Gentes del otro. El disfraz no cambia las Habilidades: no se puede hablar alemán sin saberlo.')] };
    }),
    calc('Habilidad Persona: cambiar de identidad', [{ k: 'r', l: 'Resistencia', v: 1 }, { k: 'p', l: 'Persona (puntuación)', v: 2 }], v => ({ base: v.r + v.p,
      res: t => (t >= 9 ? 'Supera el factor de dificultad 9: adopta la identidad (o vuelve a la forma natural).' : 'No llega a 9: no consigue el cambio.'),
      lineas: [linea('Tirada de Resistencia + Persona:', (v.r + v.p) + ' más el dado de estrés, contra un factor de dificultad de nueve.'), linea('Identidades distintas:', v.p + ' (una por cada punto de Persona).'),
        nota('Adoptar otra identidad, o volver a la forma natural, requiere concentrarse un asalto.')] }))
  ],
  debate: () => [
    calc('Totales del debate de un contendiente', [{ k: 'per', l: 'Percepción', v: 1 }, { k: 'com', l: 'Comunicación', v: 1 }, { k: 'int', l: 'Inteligencia', v: 2 }, { k: 'pre', l: 'Presencia', v: 1 },
      { k: 'a', l: 'Habilidad de ataque', op: ATAQUE.map((x, i) => [i, x]) }, { k: 'pa', l: 'Puntuación de la Habilidad de ataque', v: 3 },
      { k: 'd', l: 'Habilidad de defensa', op: DEFENSA.map((x, i) => [i, x]) }, { k: 'pd', l: 'Puntuación de la Habilidad de defensa', v: 3 },
      { k: 'o', l: 'Habilidad de defensa del oponente', op: DEFENSA.map((x, i) => [i, x]) },
      { k: 'rep', l: 'Reputación con la puntuación positiva más alta', v: 2 }, { k: 'con', l: 'Confianza', v: 1 }, { k: 'vh', l: 'Voluntad de Hierro (+3 a la resistencia)', chk: true },
      { k: 'e', l: 'Dado de estrés (resultado)', v: 5 }], v => {
      const mod = MOD[v.o][v.a], atq = v.com + v.pa + mod + v.e, def = v.int + v.pd + v.e, res = v.rep + v.con + (v.vh ? 3 : 0);
      return { base: null, lineas: [linea('Total de iniciativa:', (v.per + v.e) + ' (Percepción + dado de estrés).'),
        linea('Total de ataque:', atq + ' (Comunicación + ' + ATAQUE[v.a] + ' ' + v.pa + ' + modificador de ataque ' + sg(mod) + ' + dado).'),
        linea('Total de defensa:', def + ' (Inteligencia + ' + DEFENSA[v.d] + ' ' + v.pd + ' + dado).'), linea('Total de resistencia:', res + ' (Reputación positiva más alta + Confianza' + (v.vh ? ' + 3 de Voluntad de Hierro' : '') + ').'),
        nota('El modificador de ataque es el de la tabla «Modificador de ataque»: ' + ATAQUE[v.a] + ' contra ' + DEFENSA[v.o] + ' da ' + sg(mod) + '. El dado de estrés se tira por separado en cada total que lo lleva.')] };
    }),
    calc('Ventaja de ataque y debilitación', [{ k: 'a', l: 'Total de ataque', v: 12 }, { k: 'd', l: 'Total de defensa del oponente', v: 9 }, { k: 'p', l: 'Presencia del atacante', v: 1 }], v => {
      const ven = v.a > v.d ? v.a - v.d : 0;
      return { base: null, lineas: [linea('Ventaja de ataque:', ven + (ven ? ' (total de ataque − total de defensa).' : ' (el total de ataque no supera al de defensa).')), linea('Total de debilitación:', (v.p + ven) + ' (Presencia + ventaja de ataque).'),
        nota('El total de debilitación se compara con el total de resistencia del oponente. La fatiga que inflige el debate no es física; Perspicaz reduce en un punto la penalización de cada nivel de fatiga perdido.')] };
    }),
    calc('Votos según la fuerza del argumento', [{ k: 'g', l: 'Votos incondicionales del ganador', v: 10 }, { k: 'p', l: 'Votos incondicionales del perdedor', v: 20 }, { k: 'n', l: 'Votos de la facción neutral', v: 25 },
      { k: 'f', l: 'Fuerza del argumento', op: FUERZA.map(x => [x[0], x[0] + (x[0] === 7 ? '+' : '') + ': ' + x[1]]), v: 3 }, { k: 'l', l: 'Niveles de fatiga que ha perdido el ganador', v: 0 }, { k: 'q', l: 'Niveles de fatiga que ha perdido el perdedor', v: 3 },
      { k: 'u', l: 'Calcular la fuerza con la diferencia de fatiga (en vez de la tabla)', chk: true }], v => {
      const fu = v.u ? Math.max(1, Math.min(7, v.q - v.l)) : Number(v.f), t = FUERZA.find(x => x[0] === fu), nn = Math.round(v.n * t[2] / 100), ne = Math.round(v.p * t[3] / 100);
      const g = v.g + nn + ne, p = v.p - ne, rest = v.n - nn;
      return { base: null, lineas: [linea('Fuerza del argumento:', fu + (fu === 7 ? ' o más' : '') + ' (' + t[1] + ').'),
        linea('Abstenciones que votan al ganador:', t[2] + ' % de ' + v.n + ' = ' + nn + ' votos.'), linea('Enemigos que votan al ganador:', t[3] + ' % de ' + v.p + ' = ' + ne + ' votos.'),
        linea('Recuento:', 'ganador ' + g + ', perdedor ' + p + (rest ? '; los ' + rest + ' neutrales no influidos no votan.' : '.')), linea('Resultado:', g > p ? 'gana el ganador del debate.' : g < p ? 'no basta: gana el otro bando.' : 'empate.'),
        nota('Si el debate no termina con un argumento que pierde cinco o más niveles de fatiga, el vencedor técnico es el de menor penalización por fatiga. Si el debate se resuelve con un certamen, se usan los niveles de fatiga física perdidos.')] };
    }),
    calc('Testimonios', [{ k: 't', l: 'Testigo', op: TESTIMONIOS.map(x => [x[0], x[1]]) }, { k: 'q', l: 'Ratificado por el interrogatorio de un quaesitor (+3)', chk: true }], v => {
      const b = parseInt(v.t, 10) + (v.q ? 3 : 0);
      return { base: null, lineas: [linea('Bonificación:', sg(b) + ' al total de ataque (acusación) o de defensa (defensa) en el asalto en que se use.'),
        nota('Cada testimonio se usa una vez por debate; hay que describir cómo se usa al testigo para respaldar la técnica de debate.')] };
    }),
    calc('Propuestas al Código', [{ k: 't', l: 'Tipo de propuesta', op: [[0, 'Aclaración (0)'], [-1, 'Adición (−1)'], [-3, 'Corrección (−3)']] }, { k: 'g', l: 'Llevada al Gran Tribunal (−1)', chk: true }], v => {
      const pen = Number(v.t) + (v.g ? -1 : 0);
      return { base: null, lineas: [linea('Penalización a la fuerza del argumento:', sg(pen) + (pen ? '' : ' (ninguna).')),
        nota('Los Tribunales regionales solo pueden modificar su Código Periférico; para cambiar el Código de Hermes la propuesta tiene que llevarse a un Gran Tribunal.')] };
    })
  ]
};

/* ---------- el texto del libro */
function texto(S) {
  return S.bloques.map(b => {
    if (b.h) return h('h3', { class: 'm-sub', text: b.h });
    if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
    if (b.f) return h('p', { style: 'border-left:3px solid var(--rule);padding:4px 10px;margin:8px 0' }, h('b', { text: b.f }));
    if (b.n) return h('p', { class: 'fh', text: b.n });
    if (b.l) return h('ul', { class: 'ef-list' }, b.l.map(x => h('li', { text: x })));
    if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [b.caja ? h('p', null, h('b', { text: b.caja })) : null, ...b.p.map(x => h('p', { text: x }))]);
    if (b.tabla) return tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
    return h('p', { text: b.p });
  });
}

function viewTytalus(k) {
  page.innerHTML = '';
  document.title = 'La Casa Tytalus — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Tytalus' }),
    h('p', { class: 'doc-blurb', text: 'El capítulo III de «Casas de Hermes: Societates», con su texto y calculadoras: la filosofía del conflicto (physis y nomos, calicleanos e hipianos), la cultura y los nombres tytalianos, los debates erísticos, el aprendizaje y las camarillas, la intriga, las agencias y los disfraces, las reglas del debate (totales, votos, testimonios y propuestas), los titanoi, los magi leprosos y su magia.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Tytalus' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Societates, pp. ' + t.pags.replace('-', '–') + '.' }),
        ...(c ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#tytalus--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. La historia de la Casa, los hechizos y guías de Artes (que están en el catálogo de hechizos y en las guías), las fichas de los espíritus (en el bestiario) y las Virtudes y los Defectos (en el compendio) no están aquí.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Tytalus (data/tytalus.json).' })); });
}

export { viewTytalus };
