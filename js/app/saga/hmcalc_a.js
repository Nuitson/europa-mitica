/* Calculadoras de «Magia Limítrofe» (HMRE), grupo a (caps. 1-2, pp. 6-37: reglas comunes y elementalistas): CALC[id de pestaña] = () => [nodos]
   (con calc() de tradiciones.js). Exporta las ayudas que usan los demás hmcalc_*. */
import { calc, dec, linea, sg } from './tradiciones.js';
import { conSimple } from './tmcalc_a.js';

/* entero entre min y max (un número enorme no cuelga ningún bucle) */
export const ent = (n, min, max) => Math.max(min == null ? 0 : min, Math.min(max == null ? 100000 : max, Math.floor(n) || 0));
export const nivelDe = (base, m) => { let l = base; for (let i = 0; i < m; i++) l = l < 5 ? l + 1 : l + 5; return l; };
export const info = lineas => ({ base: null, lineas });
/* tirada de estrés contra un factor; estricto: hay que superarlo */
export const tira = (base, fd, si, no, lineas, estricto, pifia) => ({ base, pifia: pifia == null ? 1 : pifia, res: t => ((estricto ? t > fd : t >= fd) ? si : no),
  lineas: [...(lineas || []), linea('Sin el dado:', dec(base) + ' · hay que ' + (estricto ? 'superar ' : 'llegar a ') + dec(fd) + '.')] });

/* ---------- invocación: tabla de Poder y Tamaño (pp. 27-28) */
const TAM = [[0, -21], [1, -18], [2, -15], [3, -12], [4, -9], [5, -6], [10, -3], [15, 0], [20, 3], [25, 6], [30, 9], [35, 12], [40, 15], [45, 18], [50, 21]];
const porTam = s => (TAM.find(x => x[1] >= s) || [null])[0];
const CAR = [['aire', 'Aire'], ['tierra', 'Tierra'], ['fuego', 'Fuego'], ['agua', 'Agua']];
const COMUNES = [{ k: 'f', l: '(Forma) más baja de las usadas', v: 3, min: 0 }, { k: 'a', l: 'Aura', v: 0 }, { k: 'vis', l: 'Peones de vis (+2 cada uno)', v: 0, min: 0 }];
const pide = (tam, pod) => { const t = porTam(tam); return t == null ? null : Math.max(t, ent(pod)); };
const FUERA = 'El objetivo es mayor que el último de la tabla (Tamaño +21).';

export const CALC = {
  'a-reglas': () => [
    calc('Bono de Defensa Mágica (p. 11)', [{ k: 't', l: 'La especialidad es', op: [['arte', 'un Arte (también Difícil)'], ['hab', 'una Habilidad (también Acelerada)']] }, { k: 'p', l: 'Puntuación', v: 6, min: 0 },
      { k: 'may', l: 'Defensas Mágicas Mayores (×2)', chk: true }, { k: 'sin', l: 'Sin Defensas Mágicas', chk: true }], v => {
      const b = v.sin ? 0 : (v.t === 'arte' ? Math.ceil(ent(v.p) / 5) : ent(v.p)) * (v.may ? 2 : 1);
      return info([linea('Bono:', '+' + b + '.'), linea('Expiración acelerada:', b ? 'expiran antes: Diámetro ' + b + (b === 1 ? ' asalto' : ' asaltos') + '; Solar, horas; Lunar, días; Anual, semanas.' : 'nada.'),
        linea('Se suma a:', 'Total de Defensa (Fortuna alácrita), Aguante (Fortaleza mágica) o dificultad de Concentración del lanzador (Magias de confusión).')]);
    }, 'No se acumulan ni valen contra efectos de alcance Personal.'),
    conSimple(calc('Resistir un efecto (p. 12)', [{ k: 't', l: 'Defensa', op: [['obj', 'Objeto inamovible (control): Fuerza'], ['for', 'Fuerza de la forma (cambio): Vitalidad']] }, { k: 'c', l: 'Fuerza o Vitalidad', v: 1 }, { k: 'b', l: 'Bono de Defensa Mágica', v: 2, min: 0 },
      { k: 'm', l: 'Magnitud del efecto (solo control)', v: 3, min: 0 }, { k: 'd', l: 'Dado simple', v: 0, min: 0 }], v => {
      const base = v.c + v.b - (v.t === 'obj' ? ent(v.m) : 0);
      return info([linea('Sin el dado:', dec(base) + ' contra 9.'), linea('Resultado:', v.d > 0 ? dec(base + v.d) + (base + v.d >= 9 ? ': resiste.' : ': no resiste.') : 'falta el dado simple (hace falta ' + dec(Math.max(1, 9 - base)) + ').')]);
    }), 'Dado simple', 'Defensa mágica'),
    calc('Abrir el Don: ¿puede el maestro? (pp. 9-10)', [{ k: 't', l: 'Total de Apertura del maestro', v: 17 },
      ...[[1, 'May', 2], [2, 'Men', 3], [3, '', 0], [4, '', 0]].flatMap(([i, o, p]) => [
        { k: 'p' + i, l: 'Habilidad o Arte ' + i + ': puntuación', v: p, min: 0 },
        { k: 'o' + i, l: 'Virtud de la que sale (' + i + ')', op: [['', 'Otra o ninguna'], ['Men', 'Virtud Menor (mínimo 2)'], ['May', 'Virtud Mayor (mínimo 6)']], v: o }]),
      { k: 'ya', l: 'Don ya Abierto por otra tradición (+12)', chk: true }], v => {
      const s = [1, 2, 3, 4].reduce((a, i) => { const p = ent(v['p' + i]), m = v['o' + i] === 'May' ? 6 : v['o' + i] === 'Men' ? 2 : 0; return a + (p || m ? Math.max(p, m) : 0); }, 0);
      const fd = 2 * s + (v.ya ? 12 : 0);
      return info([linea('Factor de Dificultad:', fd + ' (2 × ' + s + (v.ya ? ' + 12' : '') + ').'),
        linea('Resultado:', v.t < fd ? 'no puede abrir su Don.' : !s ? 'se abre.' : v.t > 2 * fd ? 'se abre y conserva sus Habilidades y Artes.' : 'se abre, pero pierde sus Habilidades y Artes (y las Virtudes o Defectos asociados).')]);
    }, 'Ejemplo de Stefano (p. 10): 17 contra (6 + 3) × 2 = 18, no puede. Cómo se calcula el Total depende de la tradición. Si al maestro le falta un 2 en alguna, la Apertura queda defectuosa.'),
    calc('Aprender una Habilidad Sobrenatural con el Don Abierto (p. 10)', [{ k: 'c', l: 'Calidad de la fuente', v: 20, min: 0 }, { k: 's', l: 'Suma de Habilidades Sobrenaturales y Artes', v: 4, min: 0 }, { k: 'fav', l: 'Es Favorita de su tradición', chk: true }], v => {
      const q = v.fav ? ent(v.c) : Math.max(0, ent(v.c) - Math.max(15, ent(v.s)));
      return info([linea('Puntos de experiencia:', q + (v.fav ? ' (sin restar).' : ' (se resta al menos 15).'))]);
    }, 'Favorita: no resta las otras puntuaciones (p. 11).'),
    calc('Encontrar vis (pp. 12-13)', [{ k: 't', l: 'Cómo', op: [['sen', 'Sensibilidad a la magia: un objeto'], ['ojo', 'Sin magia: qué objetos pueden tenerla'], ['don', 'Predecir dónde habrá']] },
      { k: 'c', l: 'Percepción (o Inteligencia al predecir)', v: 1 }, { k: 'h', l: 'Sensibilidad, Conocimiento Mágico o Teoría limítrofe', v: 3, min: 0 }, { k: 'p', l: 'Peones que contiene (Sensibilidad)', v: 2, min: 0 }], v => {
      const fd = v.t === 'sen' ? 12 - ent(v.p) : v.t === 'ojo' ? 12 : 15;
      return tira(v.c + v.h, fd, v.t === 'sen' ? 'Detecta la vis.' : v.t === 'ojo' ? 'Sabe qué objetos es más probable que tengan vis.' : 'Intuye dónde puede haber vis (falta encontrarla).', 'No saca nada.');
    }),
  ],
  'a-personajes': () => [
    calc('Iniciación: el Factor de Dificultad (p. 15)', [{ k: 'f', l: 'Factor del Guion', v: 15, min: 0 }, { k: 'm', l: 'El Mistagogo', op: [[0, 'conoce el poder'], [3, 'no lo conoce: Virtud Menor (+3)'], [9, 'no lo conoce: Virtud Mayor (+9)']] }, { k: 't', l: 'Total de Iniciación', v: 17 }], v => {
      const fd = ent(v.f) + Number(v.m);
      return info([linea('Factor de Dificultad:', String(fd)), linea('Resultado:', v.t > fd ? 'lo excede: éxito.' : v.t === fd ? 'lo iguala: el texto pide «exceder».' : 'faltan ' + dec(fd - v.t) + '.')]);
    }, 'El Total de Iniciación cambia según la tradición (ver su pestaña).'),
    calc('Compañero mítico limítrofe (p. 14)', [{ k: 'd', l: 'Puntos de Defectos', v: 10, min: 0 }], v => info([linea('Puntos de Virtudes:', String(2 * ent(v.d, 0, 10) + 1) + ' (el doble, más una Virtud Menor gratis).' + (v.d > 10 ? ' Máximo 10 de Defectos.' : ''))])),
    calc('Integración: Aprehensión (p. 17)', [{ k: 'i', l: 'Inteligencia', v: 3 }, { k: 't', l: 'Teoría Mágica', v: 5, min: 0 }, { k: 'g', l: 'Genio inventivo (+3)', chk: true }, { k: 'o', l: 'Modificador de la fuente', v: 0 }], v =>
      tira(v.i + v.t + (v.g ? 3 : 0) + v.o, 18, 'Gana una Aprehensión.', 'No aprende nada (puede repetir otra estación).'),
    'Una estación por intento. Con pifia cree que la tiene y no la tiene.'),
    calc('Puntos de avance que hacen falta (pp. 17-19)', [{ k: 't', l: 'Avance', op: [[30, 'Menor: unos 30'], [45, 'Mayor: unos 45'], [60, 'Hermético: unos 60'], ['teo', 'Inventar Teoría (Magia limítrofe): 60 − teoría']], v: 30 },
      { k: 'p', l: 'Teoría Mágica o limítrofe más alta', v: 5, min: 0 }, { k: 'l', l: 'Investiga un hechicero limítrofe (el doble)', chk: true }], v => {
      const n = (v.t === 'teo' ? Math.max(0, 60 - ent(v.p)) : Number(v.t)) * (v.l ? 2 : 1);
      return info([linea('Puntos de avance:', String(n))]);
    }, 'Cada efecto inventado con la Aprehensión da puntos igual a su magnitud. Son cifras orientativas.'),
  ],
  'a-elementalistas': () => [
    calc('Rasgos elementales por Informidad (pp. 24-25)', [{ k: 'i', l: 'Puntuación de Informidad', v: 1, min: 0 }, ...CAR.map(([k, l], n) => ({ k, l: 'Elementalista de ' + l + ' (−1: no la tiene)', v: [4, -1, 6, 2][n], min: -1 }))], v => {
      const N = { aire: 'Sanguíneo', tierra: 'Melancólico', fuego: 'Colérico', agua: 'Flemático' };
      const L = CAR.filter(([k]) => v[k] >= 0).map(([k]) => {
        const r = ent(v.i) + Math.ceil(ent(v[k]) / 5);
        return linea(N[k] + ':', '+' + r + (r >= 10 ? ' (pierde el control: locura)' : r >= 6 ? ' (defecto mayor de personalidad)' : r >= 3 ? ' (defecto menor de personalidad)' : '') + '.');
      });
      return info(L.length ? L : [linea('Sin Formas:', 'no hay Rasgos elementales.')]);
    }, 'Informidad + Forma / 5 (hacia arriba). Ejemplo p. 24: Aire 4, Fuego 6, Agua 2, Informidad 1: Colérico +3, Flemático +2, Sanguíneo +2.'),
    calc('Recuperarse de una enfermedad de humor (p. 25)', [{ k: 'm', l: 'Rasgo del humor de la enfermedad', v: 2, min: 0 }, { k: 'o', l: 'Rasgo del elemento opuesto', v: 3, min: 0 }],
      v => info([linea('A la tirada de recuperación:', sg(ent(v.o) - ent(v.m)) || '0')]), 'Opuestos: aire y tierra, fuego y agua. El ejemplo de la p. 25 da +4 (suma 6 con un Colérico +3); con la regla sale +1.'),
  ],
  'a-tecnicas': () => [
    calc('Invocación (pp. 26-28)', [{ k: 'c', l: 'Vitalidad', v: 1 }, { k: 'h', l: 'Invocación', v: 3, min: 0 }, ...COMUNES, { k: 'tam', l: 'Tamaño del objetivo', v: 0, min: -21 }, { k: 'pod', l: 'Poder del objetivo', v: 0, min: 0 }], v => {
      const base = v.c + v.h + v.f + v.a + 2 * ent(v.vis), fd = pide(v.tam, v.pod);
      if (fd == null) return info([linea('Fuera de la tabla:', FUERA)]);
      return tira(base, fd, 'El objetivo aparece a su lado.', 'No lo invoca.', [linea('Coste:', '1 nivel de Fatiga a largo plazo.'),
        linea('Médico (herida leve, media, grave, incapacitante):', [0, 1, 2, 3].map(m => nivelDe(porTam(v.tam), m)).join(' · ') + '.')]);
    }, 'El Total debe cubrir el Tamaño y el Poder. Vis: como mucho la suma de sus Formas.'),
    calc('Controlar (pp. 28-29)', [{ k: 't', l: 'Tipo', op: [['teu', 'Teúrgo: un ser con Poder'], ['med', 'Médico: emoción'], ['ord', 'Médico: orden a un espíritu'], ['fil', 'Filósofo: orden a un animal'], ['mat', 'Filósofo: aguantar un material']] },
      { k: 'c', l: 'Presencia', v: 1 }, { k: 'h', l: 'Controlar', v: 3, min: 0 }, ...COMUNES, { k: 'pod', l: 'Poder del objetivo', v: 10, min: 0 }, { k: 'tam', l: 'Tamaño (filósofo)', v: 0, min: -21 }, { k: 'con', l: 'Atado en el contenedor de Invocación', chk: true }], v => {
      const base = v.c + v.h + v.f + v.a + 2 * ent(v.vis), nota = [linea('Coste:', '1 nivel de Fatiga.'), linea('Penetración:', v.con ? 'todo el Total.' : 'debe penetrar la Resistencia Mágica.')];
      if (v.t === 'med' || v.t === 'mat') return { base, pifia: 1, res: t => (v.t === 'med' ? 'Rasgo de ±' + Math.max(0, Math.ceil(t / 10)) + ' hasta que coma y duerma.' : '+' + dec(Math.max(0, t / 5)) + ' al Aguante contra ese material mientras se concentre.'),
        lineas: [linea('Sin el dado:', dec(base) + (v.t === 'med' ? ' · el Rasgo es Total / 10, hacia arriba.' : ' · suma Total / 5 al Aguante.')), ...nota] };
      const fd = v.t === 'fil' ? pide(v.tam, v.pod) : ent(v.pod);
      if (fd == null) return info([linea('Fuera de la tabla:', FUERA)]);
      return tira(base, fd, 'Obedece la orden.', 'No lo controla.', nota, v.t !== 'teu');
    }, 'El médico que da órdenes usa la más baja de sus cuatro Formas.'),
    calc('Adivinación (pp. 29-30)', [{ k: 't', l: 'Qué', op: [['det', 'Detectar (unos 100 pasos)'], ['com', 'Comunicarse (tocándolo)']] }, { k: 'c', l: 'Percepción', v: 1 }, { k: 'h', l: 'Adivinación', v: 3, min: 0 }, ...COMUNES,
      { k: 'tam', l: 'Tamaño del objetivo', v: 0, min: -21 }, { k: 'pod', l: 'Poder del objetivo', v: 0, min: 0 }], v => {
      const base = v.c + v.h + v.f + v.a + 2 * ent(v.vis), fd = v.t === 'det' ? porTam(v.tam) : pide(v.tam, v.pod);
      if (fd == null) return info([linea('Fuera de la tabla:', FUERA)]);
      return tira(base, fd, v.t === 'det' ? 'Sabe la dirección y la distancia aproximadas.' : 'Se comunica con él (si penetra su Resistencia Mágica).', 'No lo percibe.',
        [linea('Médico:', 'al atender la recuperación, ayuda mágica = Total / 5.')], true);
    }, 'Sin Fatiga.'),
    calc('Refinación: el Total de la estación (pp. 30-31)', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'h', l: 'Habilidad asociada (Medicina, Philosophiae o Reino)', v: 4, min: 0 }, { k: 'r', l: 'Refinación', v: 3, min: 0 }, { k: 'f', l: '(Forma) más baja de las usadas', v: 3, min: 0 }, { k: 'a', l: 'Aura', v: 0 }], v => {
      const t = v.i + v.h + v.r + v.f + v.a;
      return info([linea('Total de Refinación:', String(t)), linea('Extraer vis del aura (filósofo):', dec(Math.max(0, t / 10)) + ' peones.'), linea('Mover vis (filósofo):', 'hasta ' + ent(t / 5) + ' peones.')]);
    }, 'Sin tirada: una estación de taller. El libro no dice cómo redondear estas divisiones.'),
    calc('Pociones de longevidad y de vigor (pp. 30-31)', [{ k: 't', l: 'Total de Refinación', v: 25 }, { k: 'e', l: 'Edad de quien la toma', v: 50, min: 0 }, { k: 'f', l: 'Forma asociada', v: 4, min: 0 }, { k: 's', l: 'Suma de las Formas (vis que puede gastar)', v: 12, min: 0 }, { k: 'c', l: 'Característica que sube (vigor)', v: 0 }], v => {
      const vis = Math.ceil(ent(v.e) / 5), tope = ent(v.f) / 2, fin = Math.max(v.c, Math.min(v.c + Math.max(0, v.t / 5), tope));
      return info([linea('Coste:', vis + ' peones (edad / 5)' + (vis > v.s ? '; no puede gastar tantos.' : '.')), linea('Longevidad:', '+' + dec(Math.max(0, v.t / 5)) + ' a las tiradas de Envejecimiento, hasta una crisis.'),
        linea('Vigor (un año):', 'la Característica pasa de ' + sg(v.c) + ' a ' + (sg(fin) || '0') + ' (tope: la mitad de la Forma, ' + dec(tope) + ').')]);
    }),
    calc('Mover vis de otra Forma (p. 31)', [{ k: 't', l: 'Total de Refinación', v: 25 }, { k: 'n', l: 'Peones que mueve', v: 5, min: 0 }, { k: 'o', l: 'La vis no es de la Forma usada (se transforma)', chk: true, v: true }], v => {
      const n = ent(v.n), pierde = v.o ? Math.floor(n / 2) : 0;
      return info([linea('Resultado:', v.t >= 5 * n ? 'llegan ' + (n - pierde) + (pierde ? ' y se pierden ' + pierde + '.' : '.') : 'no puede: necesita un Total de ' + 5 * n + '.')]);
    }, 'El ejemplo del libro (Total 25, 5 peones) deja 2; con «la mitad, hacia abajo, se pierde» quedan 3.'),
    calc('Teúrgo: restaurar o vaciar el Poder de un ser (pp. 31-32)', [{ k: 't', l: 'Total de Refinación', v: 30 }, { k: 'p', l: 'Puntuación de Poder del ser', v: 15, min: 0 }, { k: 'f', l: 'Tu Forma frente a la suya', op: [[1, 'La misma: restaura'], [-1, 'La opuesta: vacía'], [0, 'Otra: la mitad, sumando o restando']] }], v => {
      const x = Math.max(0, Math.floor(v.t - ent(v.p))), f = Number(v.f), n = f ? x : Math.floor(x / 2);
      return info([linea('Puntos de Poder:', (f > 0 ? '+' : f < 0 ? '−' : '±') + n + '.'), linea('Vis que puede formarse:', Math.min(Math.floor(n / 5), Math.floor(ent(v.p) / 5)) + ' peones como mucho (si sobra o se le quita Poder).')]);
    }, '1 peón por cada 5 Puntos, sin pasar de Poder / 5.'),
  ],
  'a-sociedades': () => [
    calc('Total de Apertura elementalista (p. 31)', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 't', l: 'Técnica elementalista más alta', v: 4, min: 0 }, { k: 'f', l: 'Forma elementalista más baja', v: 2, min: 0 }, { k: 'a', l: 'Aura', v: 0 }],
      v => info([linea('Total de Apertura:', String(v.i + v.t + v.f + v.a) + ' (compáralo en «Reglas comunes»).')])),
    calc('Rito de Apertura de la Mente: al acabar la estación (p. 36)', [{ k: 'v', l: 'Vitalidad', v: 1 }, { k: 'r', l: 'Rasgos de Personalidad que ayudan (o estorban, en negativo)', v: 0 }], v =>
      tira(v.v + v.r, 9, 'Sale iniciado.', 'Se queda otra estación.')),
  ],
};
