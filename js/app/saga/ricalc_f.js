/* Calculadoras de «Realms of Power: The Infernal», grupo F (cap. 13 «Infernal Traditions», pp. 126-143): CALC[id de pestaña] = (tab) => [nodos].
   Las cifras y las listas salen de data/ri-f.json (el texto del libro, que hace herramientas/ri_f.py) y de las reglas que cita el capítulo; donde una regla es del
   libro básico (ArM5), la nota de la calculadora lo dice. «Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { calc, linea, tablaDe } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });

/* ---------- los datos: el texto del libro, ya montado */
let DATOS = null;
const datos = () => DATOS || (DATOS = fetch('data/ri-f.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));
/* una calculadora que necesita los datos: se pinta cuando llegan */
const conDatos = fn => {
  const c = h('div');
  c.append(nota('Cargando los datos del libro…'));
  datos().then(D => c.replaceChildren(...[].concat(fn(D)))).catch(() => c.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar data/ri-f.json.' })));
  return c;
};

/* ---------- las nueve tradiciones del capítulo */
const NOMBRES = { 'f-luciferinos': 'Los luciferinos (Luciferans)', 'f-strigae': 'Las strigae (Strigae)', 'f-martillos': 'Los Martillos de las Brujas (Witch-Hammers)',
  'f-gnosticos': 'Los gnósticos oscuros (Dark Gnostics)', 'f-hueste': 'La Hueste Pavorosa (Dread Host)', 'f-mulhidun': 'Los mulhidun (Mulhidun)',
  'f-damhadh': 'Los Damhadh-Duidsan', 'f-vagorum': 'El Ordo Vagorum', 'f-tesalia': 'Las brujas de Tesalia (Witches of Thessaly)' };
const TIPOS = { 'f-luciferinos': 'Equivocada', 'f-strigae': 'Equivocada', 'f-martillos': 'Equivocada', 'f-gnosticos': 'Corrupta', 'f-hueste': 'Corrupta', 'f-mulhidun': 'Corrupta',
  'f-damhadh': 'Societas hermética', 'f-vagorum': 'Societas hermética', 'f-tesalia': 'Societas hermética' };
function tradiciones(D) {
  return D.sec.filter(s => NOMBRES[s.id]).map(s => {
    const f = s.bloques.find(b => b.f && /^Favored Abil/.test(b.f));
    return { id: s.id, n: NOMBRES[s.id], tipo: TIPOS[s.id], pags: s.pags, hab: f.f.slice(f.f.indexOf(':') + 1).split(',').map(x => x.trim()) };
  });
}

/* las Habilidades sobrenaturales infernales según el libro: la lista de «New Virtues» de la p. 82 (Artes goéticas, Métodos impíos, Poderes impíos y las demás
   Supernaturales); «Entrancement» y «Shapechanging» son del libro básico (ArM5, pp. 65 y 67), que la tabla de reinos de este libro marca como infernales */
const CLASES = [['G', 'Arte goética', ['Ablating', 'Binding', 'Commanding', 'Summoning']], ['M', 'Método impío', ['Debauchery', 'Incantation']],
  ['P', 'Poder impío', ['Consumption', 'Diablerie', 'Effusion', 'Malediction', 'Phantasm', 'Psychomachia']],
  ['S', 'otra Habilidad sobrenatural', ['Amorphous', 'Ceremony', 'Chthonic Magic', 'Command Animals', 'Corruption', 'Entrancement', 'Hex', 'Sense Passions', 'Shapechanging']]];
const CLASE = {};
CLASES.forEach(c => c[2].forEach(x => { CLASE[x] = c[0]; }));
const TODAS = [].concat(...CLASES.map(c => c[2])).sort();
const claseDe = x => CLASE[x] || 'S';
/* cuántas de cada clase tiene un conjunto de Habilidades favorecidas */
function composicion(hab) {
  const n = { G: 0, M: 0, P: 0, S: 0 };
  hab.forEach(x => { n[claseDe(x)]++; });
  const t = [];
  if (n.M) t.push(n.M + (n.M === 1 ? ' Método' : ' Métodos'));
  if (n.P) t.push(n.P + (n.P === 1 ? ' Poder' : ' Poderes'));
  if (n.G) t.push(n.G + (n.G === 1 ? ' Arte goética' : ' Artes goéticas'));
  if (n.S) t.push(n.S + (n.S === 1 ? ' otra' : ' otras'));
  return { n, texto: t.join(' + ') };
}
const veredicto = n => (n.M === 1 && n.P === 2 && n.S === 1 ? 'Sigue la pauta de casi todas las tradiciones: un Método, dos Poderes y otra Habilidad sobrenatural (p. 126).'
  : n.G ? 'Combina Habilidades sobrenaturales con Artes infernales (goéticas), que el libro admite como alternativa («Some combine Supernatural Abilities with Infernal Arts», p. 126).'
  : 'No sigue la pauta de un Método, dos Poderes y otra Habilidad sobrenatural (p. 126); el libro invita a inventar tradiciones, pero revisa que cada Poder nuevo esté asociado a algún Método y cada Método nuevo a dos Poderes.');
const opHab = TODAS.map(x => [x, x + ' (' + CLASES.find(c => c[0] === claseDe(x))[1] + ')']);

const CALC = {
  /* ------------------------------------------------------------------ introducción (pp. 126-127) */
  'f-intro': () => [
    conDatos(D => {
      const T = tradiciones(D);
      return calc('Estudiar una Habilidad sobrenatural infernal (pp. 126-127)', [
        { k: 'trad', l: 'Tu tradición infernal', op: [['', 'Ninguna (aún no has aprendido Habilidades favorecidas de ninguna)']].concat(T.map(t => [t.id, t.n])) },
        { k: 'meta', l: 'Habilidad que estudias', op: opHab },
        { k: 'xp', l: 'Experiencia de la estación (puntos de la fuente)', v: 15, min: 0 },
        { k: 'otras', l: 'Suma de tus puntuaciones en otras Habilidades sobrenaturales (no favorecidas de tu tradición)', v: 0, min: 0 },
        { k: 'favs', l: 'Suma de tus puntuaciones en Habilidades favorecidas de tu tradición', v: 0, min: 0 }], v => {
        const t = T.find(x => x.id === v.trad), esFav = !!t && t.hab.includes(v.meta);
        const pen = esFav ? 0 : t ? v.otras : v.otras + v.favs, neto = Math.max(0, v.xp - pen);
        return { base: null, lineas: [
          linea('Experiencia útil:', neto + ' puntos (' + v.xp + ' − ' + pen + ' de penalización).'),
          linea(esFav ? 'Es una Habilidad favorecida de tu tradición:' : t ? 'No es favorecida de tu tradición:' : 'Sin tradición:',
            esFav ? 'no sufres penalización en el total de estudio y puedes aprenderla sin restar nada (p. 126-127).'
              : t ? 'restas todas tus puntuaciones en otras Habilidades sobrenaturales, pero no las de las favorecidas de tu tradición, que no hace falta restar (p. 127).'
                : 'restas todas tus puntuaciones en Habilidades sobrenaturales, como un mago que aprende Habilidades sobrenaturales mágicas (ArM5, p. 166).'),
          linea('Aprendes la Habilidad:', neto >= 5 ? 'sí: llegas a 1 en esta estación (5 puntos de experiencia son el nivel 1 en la tabla de Habilidades de ArM5).' : 'no: tienes que llegar a puntuación 1 en esa misma estación, y eso pide 5 puntos de experiencia (tabla de Habilidades de ArM5, no de este libro).'),
          nota('Hace falta estar «tocado por el mal»: un Punto de Distorsión de origen infernal, un pacto con un demonio o cualquier Virtud o Defecto infernal (p. 126). Solo se recibe el beneficio de las favorecidas de UNA tradición en toda la vida (p. 127). Las Habilidades infernales son también Virtudes sobrenaturales y pueden tomarse al crear al personaje.')] };
      });
    }),
    calc('Diseñar una tradición: ¿qué Habilidades favorecidas? (p. 126)', [
      { k: 'a', l: 'Habilidad favorecida 1', op: opHab, v: 'Debauchery' }, { k: 'b', l: 'Habilidad favorecida 2', op: opHab, v: 'Diablerie' },
      { k: 'c', l: 'Habilidad favorecida 3', op: opHab, v: 'Malediction' }, { k: 'd', l: 'Habilidad favorecida 4', op: opHab, v: 'Sense Passions' }], v => {
      const hab = [v.a, v.b, v.c, v.d], rep = hab.filter((x, i) => hab.indexOf(x) !== i), c = composicion(hab);
      return { base: null, lineas: [
        linea('Composición:', c.texto + (rep.length ? ' (repites: ' + rep.join(', ') + '; una tradición tiene cuatro Habilidades distintas)' : '') + '.'),
        linea('Veredicto:', veredicto(c.n)),
        linea('Reglas para inventar (p. 126):', 'un Poder nuevo ha de estar asociado al menos a un Método, y un Método nuevo, al menos a dos Poderes; puedes sacar Métodos y Poderes de las Virtudes del cap. 9 o inventarlos.')] };
    }, 'Las clases (Arte goética, Método, Poder) son las de la lista de «New Virtues» de la p. 82; «Entrancement» y «Shapechanging» son Virtudes del libro básico que este libro cuenta como infernales.'),
    conDatos(D => {
      const T = tradiciones(D);
      const filtro = h('select', { 'aria-label': 'Filtrar por Habilidad favorecida' }, [h('option', { value: '' }, 'Todas las Habilidades')].concat(TODAS.map(x => h('option', { value: x }, x))));
      const tipo = h('select', { 'aria-label': 'Filtrar por tipo' }, [['', 'Todos los tipos'], ['Equivocada', 'Equivocadas (misguided)'], ['Corrupta', 'Corruptas (corrupt)'], ['Societas hermética', 'Societates herméticas']].map(o => h('option', { value: o[0] }, o[1])));
      const sal = h('div', { 'aria-live': 'polite' });
      const pinta = () => {
        const L = T.filter(t => (!filtro.value || t.hab.includes(filtro.value)) && (!tipo.value || t.tipo === tipo.value));
        sal.replaceChildren(L.length ? tablaDe('Las nueve tradiciones del capítulo 13', ['Tradición', 'Tipo', 'Habilidades favorecidas', 'Composición', 'Págs.'],
          L.map(t => [t.n, t.tipo, t.hab.join(', '), composicion(t.hab).texto, t.pags.replace('-', '–')]),
          'La composición cuenta las Habilidades favorecidas por clases (p. 82): Métodos, Poderes, Artes goéticas y otras. Para ver el texto de cada tradición, su pestaña.') : nota('Ninguna tradición del libro tiene esa Habilidad como favorecida.'));
      };
      [filtro, tipo].forEach(e => e.addEventListener('change', pinta));
      pinta();
      return [h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'Consulta: tradiciones y Habilidades favorecidas' }),
        h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, [h('label', { class: 'fh' }, ['Habilidad: ', filtro]), h('label', { class: 'fh' }, ['Tipo: ', tipo])]), sal])];
    }),
    conDatos(D => {
      const T = tradiciones(D);
      return calc('¿Dos tradiciones a la vez? (p. 127)', [{ k: 'x', l: 'Una tradición', op: T.map(t => [t.id, t.n]), v: T[0].id }, { k: 'y', l: 'Otra tradición', op: T.map(t => [t.id, t.n]), v: T[1].id }], v => {
        const a = T.find(t => t.id === v.x), b = T.find(t => t.id === v.y), com = a.hab.filter(x => b.hab.includes(x));
        return { base: null, lineas: [
          linea('Habilidades favorecidas en común:', a.id === b.id ? 'es la misma tradición.' : com.length ? com.join(', ') + ' (' + com.length + ').' : 'ninguna.'),
          nota('Un personaje solo puede recibir el beneficio de las Habilidades favorecidas de una tradición en su vida: si aprende una favorecida de una, no podrá aprender nunca las favorecidas de otra como favorecidas (p. 127).')] };
      });
    })],

  /* ------------------------------------------------------------------ los luciferinos (pp. 127-129) */
  'f-luciferinos': () => [
    conDatos(D => {
      const filas = D.sec.find(s => s.id === 'f-luciferinos').bloques.find(b => b.tabla).tabla.filas;
      const MIGHT = [30, 35, 40, 45];
      return calc('Los siete sellos (Story Hook: The Coming Apocalypse, p. 128)', [{ k: 'n', l: 'Sellos que ya están rotos', op: [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i, String(i)]), v: 0 },
        { k: 'tot', l: 'Total de lanzamiento del maleficium (opcional; 0 = no calcular)', v: 0, min: 0 }], v => {
        const n = Number(v.n), L = [];
        if (n >= 7) L.push(linea('Estado:', 'los siete sellos rotos: según los luciferinos, ya nada detiene los últimos días y su señor recuperará su lugar en el Cielo (p. 128).'));
        else {
          const s = filas[n];
          L.push(linea('Siguiente sello:', s[0] + ' — ' + s[1] + '. Se rompe con un efecto de Nivel 50 (Debauchery/Diablerie, Alcance Arc, Duración Moon), siempre que el sello de la página anterior ya esté roto' + (n ? ' (' + filas[n - 1][0] + ': sí).' : ' (el primero no tiene sello previo).')));
          L.push(linea('Demonio que sale:', s[1] + (n < 4 ? ', con Infernal Might ' + MIGHT[n] + ' («the first with a score of 30, the next 35, and so on»).' : '. El libro solo da el Infernal Might de los cuatro primeros (30, 35, …), los que salen de la ciudad.')));
        }
        L.push(linea('Efectos de Nivel 50 necesarios en total:', '7, uno por sello (' + (7 - n) + ' por hacer).'));
        if (v.tot > 0) L.push(linea('Con tu total de ' + v.tot + ':', (v.tot >= 50 ? 'alcanza el Nivel 50 del efecto.' : 'no llega al Nivel 50.') + (v.tot < 40 ? ' Con un 0 en el dado, un total por debajo del Nivel del efecto − 10 (40) provoca pifias aunque ningún dado de pifia salga 0 (ejemplo de Richard de Glastonbury, p. 104).' : '')));
        L.push(nota('Si se destruye o destierra a uno de los demonios antes de acabar el rito, los luciferinos no pueden llamar a los demás y tienen que empezar de nuevo (p. 128). El cálculo de maleficia completo está en las pestañas del cap. 10.'));
        return { base: null, lineas: L };
      });
    }),
    calc('«Unknowing Evil»: cómo se rotulan los Poderes del luciferino inocente (p. 129)', [{ k: 'p', l: 'Poder infernal', op: [['Debauchery', 'Debauchery'], ['Diablerie', 'Diablerie'], ['Malediction', 'Malediction']], v: 'Debauchery' }], v => {
      const M = { Debauchery: 'Purity', Diablerie: 'Adjuration', Malediction: 'Cursing' };
      return { base: null, lineas: [linea('El Narrador puede rotularlo como:', M[v.p] + ' (su equivalente divino, en «Realms of Power: The Divine»).'),
        nota('El jugador puede usarlos como versiones infernales de los Poderes divinos hasta que descubra la verdad; el personaje no sabe que ha empezado el camino del mal (p. 129).')] };
    })],

  /* ------------------------------------------------------------------ los Martillos de las Brujas (pp. 131-132) */
  'f-martillos': () => [
    calc('Estudiar la malleus epistula (summa de Calidad 26, Nivel 1; p. 132)', [
      { k: 'hab', l: 'Habilidad que estudias', op: ['Ablating', 'Incantation', 'Psychomachia', 'Summoning'].map(x => [x, x]) },
      { k: 'mia', l: 'Eres de la tradición (estas cuatro son tus favorecidas)', chk: true, v: false },
      { k: 'act', l: 'Tu puntuación actual en esa Habilidad', v: 0, min: 0 },
      { k: 'otras', l: 'Suma de tus puntuaciones en otras Habilidades sobrenaturales (no favorecidas de tu tradición)', v: 0, min: 0 }], v => {
      const pen = v.mia ? 0 : v.otras, neto = Math.max(0, 26 - pen);
      return { base: null, lineas: [
        linea('Experiencia útil:', neto + ' puntos (Calidad 26 − ' + pen + ' de penalización).'),
        linea('Resultado:', v.act >= 1 ? 'no aprendes nada: la summa es de Nivel 1 y ya tienes la Habilidad en ' + v.act + ' (o más).'
          : neto >= 5 ? 'aprendes ' + v.hab + ' a puntuación 1 en esta estación (5 puntos de experiencia son el nivel 1; el resto no pasa de ahí, porque la summa es de Nivel 1).'
            : 'no llegas a puntuación 1 en la estación (hacen falta 5 puntos de experiencia), así que no aprendes nada.'),
        nota('El libro dice que «by studying the document for a season, characters may learn one of these powers»: estudiarlo una estación enseña una de las cuatro Habilidades (p. 132). Las reglas de estudio infernal son las de la pestaña de introducción (pp. 126-127); la regla de las summae y los 5 puntos del nivel 1 son del libro básico (ArM5).')] };
    })],

  /* ------------------------------------------------------------------ los gnósticos oscuros (pp. 133-134) */
  'f-gnosticos': () => [
    calc('La cuenta de Joaquín de Fiore: cuándo empieza la nueva era (p. 133)', [{ k: 'a', l: 'Año de la saga', v: 1220, min: 0 }], v => ({ base: null, lineas: [
      linea('Años que faltan para el 1260:', v.a < 1260 ? (1260 - v.a) + ' (la nueva era empezará en 1260).' : v.a === 1260 ? 'es el año: según Joaquín, empieza la nueva era.' : 'el 1260 pasó hace ' + (v.a - 1260) + ' años.'),
      linea('La cuenta del libro:', '42 meses de la viudez de Judit = 42 × 30 = ' + 42 * 30 + ' días, y «with the Lord, a day is like a year»: el año es 1260; también cuenta unas cuarenta y dos generaciones desde el nacimiento de Cristo.'),
      nota('Según Joaquín, en la nueva era la jerarquía actual desaparecerá y una nueva orden de monjes guiará a la humanidad; las observancias eclesiásticas serían superfluas y los hombres vivirían «in a continual ecstasy» (p. 133).')] }))],

  /* ------------------------------------------------------------------ los Damhadh-Duidsan (pp. 137-138) */
  'f-damhadh': () => [
    calc('Plantilla de un Damhadh-Duidsan (p. 138)', [
      { k: 'tipo', l: 'Personaje', op: [['mago', 'Mago (plantilla de Ex Miscellanea)'], ['comp', 'Compañero sin el Don'], ['mit', 'Compañero mítico']] },
      { k: 'libre', l: 'Virtud libre (solo magos)', op: [['Shapechanging', 'Shapechanging'], ['Giant Blood', 'Giant Blood'], ['Incantation', 'Incantation']] },
      { k: 'len', l: 'Tu puntuación en la Lengua con la que descifras las letras del Ogam', v: 2, min: 0 }], v => {
      const L = [];
      if (v.tipo === 'mago') L.push(linea('Virtudes y Defectos gratuitos:', 'Puissant Corpus, Necessary Condition (runes) y ' + v.libre + ' (p. 138). Sale de la plantilla de mago de Ex Miscellanea.'));
      else if (v.tipo === 'comp') L.push(linea('Compañero:', 'diséñalo con una o varias de las Habilidades favorecidas de la tradición (Consumption, Incantation, Malediction, Shapechanging; p. 138). Puede ser de la misma raza sin tener el Don.'));
      else L.push(linea('Compañero mítico:', 'usa la plantilla del Diabolist (cap. 10, «The Maleficia»; p. 138).'));
      L.push(linea('Ogam:', v.len >= 2 ? 'puedes inscribir conjuros con las letras del Ogam: basta una Lengua de 2 o más para deletrearlas y no hace falta ninguna Habilidad especial (p. 137).' : 'te falta Lengua: hace falta al menos 2 para deletrear las letras y poder inscribir conjuros con Ogam (p. 137).'));
      L.push(nota('«Giant Blood» es muy común en la tradición (p. 138). Muchos de sus miembros no estudian las Habilidades favorecidas, que son parte de los maleficia, y tratan de dejar atrás los rastros de su pasado infernal.'));
      return { base: null, lineas: L };
    })],

  /* ------------------------------------------------------------------ el Ordo Vagorum (p. 139) */
  'f-vagorum': () => [
    calc('Requisitos de un vagante (Goliard) infernal (p. 139)', [
      { k: 'cler', l: 'Tiene Clerk o Educated', chk: true, v: false }, { k: 'comp', l: 'Tiene una Compulsion pecaminosa', chk: true, v: false },
      { k: 'pas', l: 'Tiene un Defecto o Virtud que explique su pasado infernal (Diabolic Past, Student of the Infernal…)', chk: true, v: false },
      { k: 'mago', l: 'Es un mago', chk: true, v: false }, { k: 'casa', l: 'Casa (si es mago)', op: [['', 'Ninguna / otra'], ['Mercere', 'Mercere'], ['Jerbiton', 'Jerbiton']] }], v => {
      const falta = [];
      if (!v.cler) falta.push('Clerk o Educated');
      if (!v.comp) falta.push('una Compulsion pecaminosa');
      if (!v.pas) falta.push('una Virtud o Defecto que explique su pasado infernal');
      if (v.mago && !v.casa) falta.push('pertenecer a la Casa Mercere o a la Casa Jerbiton');
      return { base: null, lineas: [linea('¿Cumple?', falta.length ? 'No: le falta ' + falta.join('; ') + '.' : 'Sí: cumple los requisitos para unirse a los Goliardos que da «Houses of Hermes: True Lineages» y que el libro repite (p. 139).'),
        nota('Tanto los Redcaps como los demás vagantes siguen esos requisitos. Pueden tomar como Virtudes, al crear al personaje, cualquiera de las Habilidades favorecidas: Consumption, Corruption, Debauchery y Psychomachia (p. 139).')] };
    })],

  /* ------------------------------------------------------------------ las brujas de Tesalia (pp. 140-142) */
  'f-tesalia': () => [
    calc('Plantilla de una tesalia (p. 142)', [{ k: 't', l: 'Personaje', op: [['ex', 'Maga tesalia de Ex Miscellanea'], ['otra', 'Bruja de otra Casa'], ['hija', 'Hija de Erictho (compañera o compañera mítica)']] }], v => ({ base: null, lineas: [
      linea('Diseño:', v.t === 'ex' ? 'Affinity with Vim, Summoning y Painful Magic como Virtudes y Defectos gratuitos; puede aprender Chthonic Magic durante el aprendizaje (p. 142).'
        : v.t === 'otra' ? 'Debe aprender Chthonic Magic durante el aprendizaje, como las demás brujas de la tradición (p. 142).'
          : 'Se diseña como un Spirit Master (cap. 9), y además toma Commanding y Hex al crear al personaje (p. 142).'),
      nota('Las Habilidades favorecidas de la tradición son Chthonic Magic, Commanding, Hex y Summoning. Los magos tesalios que siguen en contacto con las Hijas de Erictho pueden aprender sus Habilidades sobrenaturales sin penalización, por ser de la misma tradición infernal (pp. 140, 142).')] })),
    calc('«Drawing Down the Moon»: la Conexión Arcana (p. 141)', [
      { k: 'via', l: 'Qué ordena la bruja a Selene', op: [['cop', 'Tomar la forma del hombre y copular con ella'], ['vir', 'Volver al cielo dejando el virus lunare']] },
      { k: 'mat', l: 'Material del kolossos (muñeco), si lo hace', op: [['', 'No hace muñeco'], ['cera', 'Cera'], ['lana', 'Lana'], ['masa', 'Masa'], ['plomo', 'Plomo'], ['bronce', 'Bronce'], ['barro', 'Barro']] },
      { k: 'antes', l: 'Añade el virus lunare a la mezcla antes de modelar el muñeco', chk: true, v: true }], v => {
      if (v.via === 'cop') return { base: null, lineas: [linea('Resultado:', 'la bruja sacia su deseo con el demonio bajo la forma del hombre, y quizá queda embarazada de su semilla (p. 141). No queda virus lunare, así que no hay Conexión Arcana.')] };
      const L = [linea('Virus lunare:', 'sustancia espumosa que se recoge de la tierra y las plantas bajo el lugar; se trata como una Conexión Arcana con el hombre seducido y dura un mes.')];
      if (v.mat) {
        const dura = ['plomo', 'bronce', 'barro'].includes(v.mat);
        L.push(linea('Muñeco (kolossos):', v.antes ? 'con el virus lunare en la mezcla se vuelve una Conexión Arcana fija, que dura mientras la figura esté entera y se reconozca como el objetivo. El material (' + v.mat + ') es «' + (dura ? 'más duradero' : 'de los más comunes') + '».'
          : 'si el virus lunare no se añade antes de modelar el muñeco, este no se convierte en una Conexión Arcana fija (p. 141).'));
        L.push(nota('Este proceso es mágico, no infernal, aunque el muñeco pueda usarse para fines infernales (p. 141).'));
      }
      return { base: null, lineas: L };
    })]
};

export { CALC };
