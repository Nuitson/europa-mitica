/* La Casa Guernicus: la página (#guernicus, #guernicus--<id>) con las reglas del capítulo 2 de «Casas de Hermes: Castas» (pp. 38-85):
   una pestaña por tema (el Consejo de Magvillus, el Código de Hermes, el Código Periférico, el procedimiento en un Tribunal, los deberes
   y poderes del Quaesitor, los magi Guernicus, la magia quaesitorial y los Rituales de Fenicil), con su texto entero y una calculadora
   de sus tiradas y repartos. El texto está en data/guernicus.json (lo hace herramientas/guernicus_castas.py).
   Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones), con licencia CC BY-SA 4.0. */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/guernicus.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const vsFd = (fd, ok, mal) => t => (t >= fd ? ok : mal);
const ent = n => (Number.isInteger(n) ? String(n) : dec(n));

/* ---------- las calculadoras de cada sección */
const CALC = {
  consejo: () => [calc('Quórum y mayoría del pleno del Consejo de Magvillus', [{ k: 'n', l: 'Magi presentes en la reunión', v: 31 }, { k: 'f', l: 'Votos a favor' }, { k: 'c', l: 'Votos en contra' }], v => {
    const q = v.n >= 21, may = Math.floor(v.n / 2) + 1;
    return { base: null, lineas: [linea('Quórum:', q ? 'sí hay (' + v.n + ' de los 31 magi del pleno; hacen falta 21).' : 'no hay: hacen falta 21 de los 31 magi del pleno, y hay ' + v.n + '.'),
      linea('Mayoría simple:', may + ' votos de los ' + v.n + ' presentes.'),
      linea('Resultado:', v.f + v.c === 0 ? 'sin votos todavía.' : !q ? 'no hay quórum, no se vota.' : v.f > v.c ? 'se aprueba (' + v.f + ' contra ' + v.c + ').' : v.f < v.c ? 'se rechaza (' + v.f + ' contra ' + v.c + ').' : 'empate (' + v.f + ' contra ' + v.c + '): el libro no dice quién lo deshace.'),
      h('p', { class: 'fh', text: 'El pleno son 31 magi: la cámara alta (seis magi Guernicus más el Primus) y la baja (veinticuatro: los Quaesitores de las otras Casas y el Quaesitor Presidente de cada Tribunal). Las decisiones se toman por mayoría simple; la cámara alta, sola, solo gobierna los asuntos internos de la Casa.' })] };
  })],
  procedimiento: () => [
    calc('Reparto de una multa o de los bienes de una Marcha de Magi', [{ k: 't', l: 'Qué se reparte', op: [['multa', 'Una multa'], ['marcha', 'Los bienes de un expulsado (Marcha de Magi)']] }, { k: 'c', l: 'Valor total (peones, libras de plata…)', v: 12 },
      { k: 'ac', l: 'El damnificado es además la parte acusadora (Marcha de Magi)', chk: true }, { k: 'q', l: 'Un Quaesitor hizo de fiscal además de investigar (multa)', chk: true }], v => {
      if (v.t === 'multa') return { base: null, lineas: [linea('Parte acusadora' + (v.q ? ' (el Quaesitor que hizo de fiscal)' : '') + ':', ent(v.c / 3) + ' (un tercio).'), linea('Arcas del Tribunal:', ent(v.c * 2 / 3) + ' (las dos terceras partes).'),
        h('p', { class: 'fh', text: 'De las arcas del Tribunal se encarga el Praeco, y de su contabilidad el Mercere de mayor rango. Las multas y los daños y perjuicios se pagan en vis o con objetos encantados.' })] };
      return { base: null, lineas: [linea('Al damnificado:', ent(v.c / 4) + ' (una cuarta parte).'), linea('A la parte acusadora:', ent(v.c / 4) + ' (una cuarta parte)' + (v.ac ? '; como el damnificado es también la acusación, recibe en total ' + ent(v.c / 2) + ' (la mitad).' : '.')),
        linea('Al heredero:', ent(v.c / 2) + ' (la mitad que falta).'), h('p', { class: 'fh', text: 'Si hay más de un damnificado, el Quaesitor Presidente divide entre ellos la parte de los damnificados. Las arcas del Tribunal no pueden sacar beneficio de convocar una Marcha de Magi.' })] };
    }),
    calc('Votación en el Tribunal', [{ k: 't', l: 'Qué se vota', op: [['simple', 'Un caso o una propuesta (mayoría simple)'], ['merced', 'Apelar a la misericordia tras una condena'], ['valida', 'Validar el Tribunal (dos tercios)']] },
      { k: 'f', l: 'Votos a favor' }, { k: 'c', l: 'Votos en contra' }], v => {
      const tot = v.f + v.c;
      let r;
      if (!tot) r = 'sin votos todavía.';
      else if (v.t === 'valida') r = v.f * 3 >= tot * 2 ? 'se valida el Tribunal (' + v.f + ' de ' + tot + ' son al menos dos tercios).' : 'no se valida (' + v.f + ' de ' + tot + ' no llegan a dos tercios, ' + Math.ceil(tot * 2 / 3) + ').';
      else if (v.f === v.c) r = v.t === 'merced' ? 'empate: en las votaciones sobre la misericordia, la decisión falla en contra de la proposición.' : 'empate: lo resuelve el Praeco.';
      else r = v.f > v.c ? 'sale adelante (' + v.f + ' contra ' + v.c + ').' : 'no sale adelante (' + v.f + ' contra ' + v.c + ').';
      return { base: null, lineas: [linea('Resultado:', r), h('p', { class: 'fh', text: 'Se decide por mayoría simple y los empates los resuelve el Praeco; en la votación de la misericordia (si el Tribunal reclama o no una Marcha de Magi) el empate va en contra. Para validar el Tribunal al cerrarlo hace falta una mayoría de dos tercios; si se invalida, todas sus sentencias quedan anuladas. El libro no dice cómo cuentan las abstenciones: aquí no cuentan.' })] };
    }),
    calc('Lo que cuesta una investigación infundada', [{ k: 'e', l: 'Estaciones de la investigación' }, { k: 't', l: 'Tarifa por estación (peones)', v: 3 }, { k: 'v', l: 'Vis gastada en la investigación (peones)' }], v => ({ base: null, lineas: [
      linea('Si la denuncia carece de fundamento:', 'el demandante paga ' + (v.e * v.t + v.v) + ' peones (' + v.e + ' × ' + v.t + ' de tarifa estacional, más ' + v.v + ' de vis).'),
      linea('Si no:', 'el Tribunal paga al Quaesitor de sus propios fondos; la vis gastada se le devuelve de las arcas (si hay liquidez).'),
      h('p', { class: 'fh', text: 'Para la tarifa se podría fijar una cifra de unos tres peones por estación, aunque el narrador decide las tarifas estacionales y varían entre sagas y Tribunales.' })] }))],
  quaesitor: () => [calc('Veto del Quaesitor Presidente', [{ k: 'i', l: 'Inteligencia' }, { k: 'd', l: 'Derecho Hermético' }], v => {
    const b = v.i + v.d, falta = Math.max(0, 6 - b);
    return { base: null, lineas: [linea('Total sin el dado:', b + ' contra 6+.'), linea('Para que el conflicto sea claro y sin ambigüedades:', falta ? 'te hace falta un ' + falta + ' o más en el dado simple (de 0 a 9).' : 'ya llegas sin tirar el dado.'),
      h('p', { class: 'fh', text: 'El veto solo se usa cuando un caso entra claramente en conflicto con el Código o con una sentencia de un Tribunal superior. El Quaesitor Presidente lo decide con sus dos consejeros. El Consejo de Magvillus revisa todo uso del veto y el Tribunal puede apelar al Gran Tribunal.' })] };
  })],
  magia: () => [
    calc('Sentidos Aguzados', [{ k: 'per', l: 'Percepción' }, { k: 'pen', l: 'Penetración' }, { k: 'seg', l: 'Escogida por segunda vez (se suma a la tirada de Percepción)', chk: true }, { k: 'sa', l: 'Puntuación en Sentidos aguzados' },
      { k: 'm', l: 'Magnitud del Poder de la criatura o del hechizo Hermético que se busca' }], v => {
      const base = v.per + v.pen + (v.seg ? v.sa : 0), fd = 6 + v.m;
      return { base: base, pifia: 1, res: vsFd(fd, 'Se da cuenta de que algo no encaja: puede investigar más a fondo con otros hechizos.', 'No nota nada raro.'), lineas: [linea('Total sin el dado:', base + ' contra un Factor de Dificultad de ' + fd + ' (6 + la magnitud).'),
        h('p', { class: 'fh', text: 'Es una tirada oculta: la hace el narrador en nombre del jugador. Solo se aplica a los hechizos que mejoran los sentidos.' })] };
    }),
    calc('Cuánto queda de un residuo mágico', [{ k: 'm', l: 'Magnitud del hechizo cuando expira', v: 5 }, { k: 'a', l: 'Veces que ha vuelto a pasar su duración (asaltos, si es Momentáneo)' },
      { k: 'u', l: 'Duración del hechizo', op: [['mes', 'Momentánea, Concentración o Diámetro (la magnitud negativa se pierde cada mes)'], ['anio', 'Otra duración (la magnitud negativa se pierde cada año)']] }, { k: 'n', l: 'Meses o años desde que llegó a cero' }], v => {
      const m0 = Math.ceil(v.m / 2), m1 = m0 - v.a, u = v.u === 'mes' ? 'meses' : 'años';
      const fin = m1 > 0 ? m1 : -v.n;
      return { base: null, lineas: [linea('Al expirar el hechizo:', 'la magnitud se divide a la mitad: ' + m0 + ' (el libro no dice cómo redondear; aquí, hacia arriba).'),
        linea('Magnitud ahora:', fin + (m1 > 0 ? ' (todavía positiva).' : fin <= -10 ? ': el residuo ha desaparecido por completo.' : ' (negativa, tras ' + v.n + ' ' + u + ' desde que llegó a cero).')),
        h('p', { class: 'fh', text: 'Después de la mitad, el residuo pierde una magnitud cada vez que vuelve a pasar la duración del hechizo (los Momentáneos, una por asalto). Al llegar a cero se pierde una al mes (Momentánea, Concentración y Diámetro) o una al año (las demás), y la magnitud pasa a ser negativa. Se puede detectar hasta que alcanza –10.' })] };
    }),
    calc('Copiar la impronta de otro magus con Enmascarar la magia', [{ k: 'int', l: 'Inteligencia' }, { k: 'pre', l: 'Precisión' }, { k: 'mod', l: 'Cómo se recuerda la impronta', op: [[-3, 'De memoria (−3)'], [0, 'Con un efecto de Creo Mentem (sin penalización)'], [3, 'Con un ejemplar de la impronta a mano (+3)']] }], v => {
      const base = v.int + v.pre + Number(v.mod);
      return { base: base, pifia: 1, res: t => 'Factor de Dificultad de la impronta falsa: ' + t + ' (queda incrustado en el hechizo: no se vuelve a calcular en cada lanzamiento).', lineas: [linea('Total sin el dado:', base + '.')] };
    }),
    calc('Descubrir una impronta falsa', [{ k: 'per', l: 'Percepción' }, { k: 'at', l: 'Atención' }, { k: 'fd', l: 'Factor de Dificultad de la impronta falsa' }], v => {
      const base = v.per + v.at;
      return { base: base, pifia: 1, res: vsFd(v.fd, 'Con Recuerdo indeleble, el Quaesitor ve que las improntas no coinciden.', 'La impronta falsa pasa por buena.'), lineas: [linea('Total sin el dado:', base + ' contra ' + v.fd + '.'),
        h('p', { class: 'fh', text: 'Se hace junto con cualquier otra tirada de Sentidos aguzados, que también puede detectar estas improntas suplantadas.' })] };
    })],
  fenicil: S => {
    const R = S.rituales, op = R.map((r, i) => [i, r.n + ' (Factor de Dificultad ' + r.fd + ', ' + r.tipo + ')']);
    return [calc('Lanzar un ritual de Fenicil', [{ k: 'r', l: 'Ritual', op: op }, { k: 'vit', l: 'Vitalidad del director del ritual' }, { k: 'hab', l: 'Suma de las puntuaciones de las Habilidades de los participantes' },
      { k: 'aura', l: 'Aura' }, { k: 'dado', l: 'Tirada de dado' }, { k: 'mer', l: 'Todos los participantes tienen la Virtud Magia Mercuriana', chk: true }], v => {
      const r = R[Number(v.r)], tot = v.vit + v.hab + v.aura + v.dado, pen = tot - r.fd, mit = Math.ceil(r.fd / 2), div = v.mer ? 2 : 1;
      return { base: null, lineas: [linea('Total de Lanzamiento:', v.vit + ' + ' + v.hab + ' + ' + v.aura + ' + ' + v.dado + ' = ' + tot + ' contra un Factor de Dificultad de ' + r.fd + ': ' + (tot >= r.fd ? 'surte efecto (Penetración ' + pen + ').' : 'no surte efecto.')),
        linea('Comunión Entre Magi:', 'antes de empezar, el grupo lanza hechizos con una magnitud combinada de ' + r.fd + '.'),
        linea('Vis:', Math.ceil(r.fd / div) + ' peones' + (v.mer ? ' (la mitad, por la Magia Mercuriana)' : '') + '; la mitad (' + Math.ceil(mit / div) + ') puede sustituirse por materiales exóticos: ' + Math.ceil(mit / div) + ' libras de plata (una por peón), preparados en el laboratorio durante una estación.'),
        linea('Tiempo:', r.tipo === 'mayor' ? 'una estación (se trata como una actividad de laboratorio).' : (r.fd * 5) + ' minutos (cinco por cada punto del Factor de Dificultad: ' + dec(r.fd * 5 / 60) + ' horas).'),
        h('p', { class: 'fh', text: 'Total de Lanzamiento: Vitalidad + suma de las Habilidades + Aura + tirada de dado. La tirada la hace el director del ritual. Salvo en situaciones de estrés o si se altera el lanzamiento, no hay dado de pifia. El libro no dice qué dado se tira; para el ejemplo del libro (30 magi y la cámara alta: 2 + 130 + 4 + 3 = 139), pon aquí la tirada que corresponda.' })] };
    })];
  },
};

/* ---------- el texto del libro */
const ritual = r => h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [h('h4', { class: 'm-sub4', text: r.n }),
  h('p', { class: 'fh' }, h('b', { text: r.ta + ', A: ' + r.a + ', D: ' + r.d + ', O: ' + r.o })), ...r.p.map(x => h('p', { text: x })), linea('Factor de Dificultad:', String(r.fd)), r.nota ? h('p', { class: 'fh', text: r.nota }) : null].filter(Boolean));
function texto(S) {
  return S.bloques.map(b => {
    if (b.h) return h('h3', { class: 'm-sub', text: b.h });
    if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
    if (b.f) return h('p', { style: 'border-left:3px solid var(--rule);padding:4px 10px;margin:8px 0' }, h('b', { text: b.f }));
    if (b.n) return h('p', { class: 'fh', text: b.n });
    if (b.l) return h('ul', { class: 'ef-list' }, b.l.map(x => h('li', { text: x })));
    if (b.rit) return ritual(b.rit);
    if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [h('p', null, h('b', { text: b.caja || 'Recuadro' })), ...b.p.map(x => h('p', { text: x }))]);
    if (b.tabla) return tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
    return h('p', { text: b.p });
  });
}

function viewGuernicus(k) {
  page.innerHTML = '';
  document.title = 'La Casa Guernicus — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Guernicus' }),
    h('p', { class: 'doc-blurb', text: 'Las reglas del capítulo 2 de «Casas de Hermes: Castas», con su texto y una calculadora de sus tiradas y repartos: el Consejo de Magvillus, el Código de Hermes y el Código Periférico, el procedimiento en un Tribunal (acusación, defensa, sanciones y Marchas de Magi), los deberes y poderes del Quaesitor, los magi Guernicus, la magia quaesitorial y los Rituales de Fenicil.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Guernicus' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Castas, pp. ' + t.pags.replace('-', '–') + '.' }),
        c ? h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c]) : null, ...texto(t));
      if (!inicio) history.replaceState(null, '', '#guernicus--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. La historia de la Casa, la descripción de Magvillus y de la Prima y los hechizos (que están en el catálogo de hechizos) no están: solo sus reglas.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Guernicus (data/guernicus.json).' })); });
}

export { ritual, viewGuernicus };
