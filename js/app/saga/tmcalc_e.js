/* Calculadoras de «The Mysteries, Revised Edition», grupo e (caps. 9-11, pp. 75-101: teúrgia, Gran Talismán y magia aritmética):
   CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). Entre paréntesis, la página. Lo que es igual en «Cultos Mistéricos» se enlaza. */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';

const ent = (n, max) => Math.max(0, Math.min(max == null ? 1000 : max, Math.floor(n)));
const nivelDe = (base, m) => { let l = base; for (let i = 0; i < m; i++) l = l < 5 ? l + 1 : l + 5; return l; };
const vsFd = (fd, ok, mal) => t => (t >= fd ? ok : mal);
const enlace = (antes, href, t) => h('p', { class: 'fh' }, [antes + ' ', h('a', { href: href, text: t }), '.']);

const CALC = {
  'e-teurgia': () => [
    calc('Nombres de Poder (pp. 76-78)', [{ k: 'a', l: 'Bono del 1er nombre', v: 3, min: 0 }, { k: 'b', l: 'Bono del 2º', v: 0, min: 0 }, { k: 'c', l: 'Bono del 3º', v: 0, min: 0 }, { k: 'mt', l: 'Teoría Mágica', v: 5, min: 0 }], v => {
      const l = [v.a, v.b, v.c].map(x => ent(x)).filter(x => x), s = l.reduce((x, y) => x + y, 0), tot = Math.min(s, ent(v.mt));
      return { base: null, lineas: [linea('Nivel de cada hechizo Name of Power:', l.length ? l.map(x => '+' + x + ' → ' + 5 * x).join(' · ') : 'ninguno') , linea('Bono que se suma:', '+' + tot + (s > tot ? ' (suman ' + s + ', pero no pasan de la Teoría Mágica)' : '') + '.')] };
    }, 'Nivel = 5 x bono; Alcance, Duración y Objetivo fijos. Hay que decirlos en voz firme o alta: se suman al Total de Lanzamiento (y al de Laboratorio en los hechizos teúrgicos).')
  ],
  'e-invocacion': () => [
    calc('Inventar un hechizo teúrgico: Total de Laboratorio (p. 79)', [{ k: 't', l: 'Técnica', v: 8 }, { k: 'f', l: 'Forma', v: 8 }, { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'mt', l: 'Teoría Mágica', v: 5 }, { k: 'a', l: 'Aura', v: 0 },
      { k: 'c', l: 'Conocimiento del Reino', v: 3 }, { k: 'n', l: 'Suma de Nombres de Poder', v: 0, min: 0 }, { k: 'b', l: 'Otras bonificaciones', v: 0 }], v => {
      const nom = Math.min(ent(v.n), ent(v.mt));
      return { base: null, lineas: [linea('Total de Laboratorio:', String(v.t + v.f + v.i + v.mt + v.a + v.c + nom + v.b) + ' (Nombres ' + sg(nom) + ').')] };
    }, 'Los nombres usados en el diseño quedan fijos: hay que decirlos al invocar.'),
    calc('Invocar el Espíritu de (hechizo) (pp. 79-80)', [{ k: 'm', l: 'Poder del espíritu', v: 20, min: 0 }, { k: 'd', l: 'Duración de la invocación', op: [[0, 'Momentánea'], [1, 'Concentración o Diámetro'], [2, 'Sol'], [3, 'Luna'], [4, 'Año']], v: 2 },
      { k: 'x', l: 'Niveles añadidos para Penetración', v: 0, min: 0 }, { k: 'n', l: 'Nivel del hechizo que hará (≤ Poder)', v: 20, min: 0 },
      { k: 'ca', l: 'Ajuste al instruirlo', op: [[-1, 'Bajar un paso (−1 magnitud)'], [0, 'Sin cambios'], [1, 'Subir un paso (+1 magnitud)']], v: 1 }, { k: 'a', l: 'Modificador del aura', v: 2 }], v => {
      const m = ent(v.m), x = ent(v.x), n = ent(v.n), c = Number(v.ca);
      const aj = c > 0 ? nivelDe(n, 1) : c < 0 ? Math.max(1, n <= 5 ? n - 1 : Math.max(5, n - 5)) : n, tot = m + v.a, pen = tot - aj + 2 * x;
      return { base: null, lineas: [linea('Nivel del hechizo de Invocación:', nivelDe(m, Number(v.d)) + x + ' (Poder ' + m + ', duración, ' + sg(x) + ' de Penetración).'),
        linea('Total de Lanzamiento del espíritu:', tot + ' (sin dado, no puede pifiar).'), linea('Nivel ajustado del efecto:', String(aj)),
        linea('Resultado:', n > m ? 'el efecto supera su Poder: no puede hacerlo.' : tot >= aj - 10 ? 'lo lanza (Total ≥ nivel − 10).' : 'falla: necesita ' + (aj - 10) + '.'),
        linea('Total de Penetración:', pen + ' (' + tot + ' − ' + aj + ' + ' + 2 * x + ').')] };
    }, 'La primera vez hay que superar su Resistencia Mágica. Ejemplo de Akkala: Poder 20, Sol = nivel 30; aura feérica +2 y Alcance a Vista (25): Total 22, Penetración −3. Nissila (15 niveles, aura divina −9, sin ajuste): con la fórmula 11 − 20 + 30 = +21; el libro dice +23.'),
    calc('Invocar el Espíritu de (Forma) (p. 80)', [{ k: 'm', l: 'Poder del espíritu', v: 20, min: 0 }, { k: 'a', l: 'Modificador del aura', v: 0 }, { k: 'n', l: 'Nivel del efecto pedido', v: 10, min: 0 }], v => {
      const tot = Math.ceil((ent(v.m) + v.a) / 2), pen = tot - ent(v.n);
      return { base: null, lineas: [linea('Total de Lanzamiento:', tot + ' ((Poder + aura) ÷ 2, hacia arriba).'), linea('Total de Penetración:', String(pen)), linea('Nivel base de la Invocación:', String(ent(v.m)))] };
    }, 'Lanza como si fuera magia espontánea, sin dado. Hace falta un espíritu y un hechizo por cada combinación de Artes.'),
    enlace('Los puntos de «Invoke the Pact of (Daimon)» (misma cuenta) están en', '#misterios-hermeticos--g-daimones', 'Daimones')
  ],
  'e-demonicos': () => [
    calc('Ofrecerse a un Daimon como aliado (p. 81-82)', [{ k: 't', l: 'Técnica propuesta', v: 20 }, { k: 'f', l: 'Forma propuesta', v: 20 }, { k: 'm', l: 'Poder del Daimon', v: 20, min: 0 }], v => {
      const m = ent(v.m), s = v.t + v.f;
      return { base: null, lineas: [linea('Regla orientativa:', s < 2 * m ? 'probablemente lo rechace (' + s + ' < 2 x ' + m + ').' : 'puede aceptarlo (' + s + ' ≥ 2 x ' + m + ').'), linea('Sacrificio previo:', Math.ceil(m / 5) + ' peones de vis (Poder ÷ 5).')] };
    }, 'Solo se vincula un Aspecto del Daimon. El vínculo se hace como el de un familiar espíritu.'),
    enlace('El Total de Laboratorio y el vis del vínculo:', '#misterios-hermeticos--d-familiar', 'Familiar espíritu')
  ],
  'e-ascension': () => [
    calc('Ascendant Form y sus puntos de Transformación (pp. 82-84)', [{ k: 't', l: 'Mejor Técnica', v: 34 }, { k: 'f', l: 'Mejor Forma', v: 32 }, { k: 'n', l: 'Nivel del ritual Ascendant Form', v: 66 }, { k: 'tr', l: 'Nivel del ritual Transformation', v: 75 },
      { k: 'c1', l: 'Características a −1', v: 2, min: 0 }, { k: 'c2', l: 'Características a −2', v: 1, min: 0 }, { k: 'c3', l: 'Características a −3', v: 0, min: 0 }, { k: 'd', l: 'Decrepitud', v: 2, min: 0 },
      { k: 'v', l: 'Puntos de Virtudes (Mayor 3, Menor 1)', v: 17, min: 0 }, { k: 'e', l: 'Puntos de Defectos (Mayor 3, Menor 1)', v: 14, min: 0 }, { k: 'fam', l: 'Vínculo con familiar animal (0 si no hay)', v: 0, min: 0 }], v => {
      const min = Math.max(40, v.t + v.f), coste = ent(v.c1) + 3 * ent(v.c2) + 6 * ent(v.c3), exc = ent(v.e) > ent(v.v) ? 5 * ent(v.e) : 0;
      const tot = v.n + 3 * coste + 5 * ent(v.d) + exc, por = v.tr - v.n;
      const L = [linea('Nivel mínimo de Ascendant Form:', min + (v.n < min ? ' (el elegido no llega).' : '.')), linea('Poder (Might) al ascender:', dec(v.n / 2) + ' (nivel ÷ 2).'),
        linea('Puntos necesarios:', tot + ' (' + v.n + ' + 3 x ' + coste + ' + 5 x ' + ent(v.d) + (exc ? ' + ' + exc + ' por Defectos' : '') + ').'),
        linea('Puntos por ritual:', por > 0 ? String(por) : 'ninguno: Transformation debe ser de más nivel.'), linea('Ceremonias:', por > 0 ? String(Math.max(0, Math.ceil(tot / por))) : '—')];
      if (v.fam > 0) L.push(linea('Familiar animal:', Math.ceil(v.fam / 5) + ' peones de vis más (vínculo ÷ 5).'));
      return { base: null, lineas: L };
    }, 'Cada Transformation tiene que superar la Resistencia Mágica del jerarca. Ejemplo de Gloria: 66 + 3 x 5 + 5 x 2 = 91; 75 − 66 = 9 por ritual: 11 ceremonias.'),
    calc('Resistir la Transformation (p. 84)', [{ k: 's', l: 'Resistencia (Stamina)', v: 1 }], v => ({ base: v.s, pifia: 1, res: vsFd(9, 'Aguanta el dolor.', 'Se desmaya (aún se beneficia del ritual, salvo pifia).'),
      lineas: [linea('Factor de Dificultad:', '9.')] })),
    calc('Puntos Daimónicos y en qué se gastan (pp. 85-86)', [{ k: 'n', l: 'Nivel del hechizo de invocación', v: 40, min: 0 }, { k: 'c', l: 'Característica a subir en 1: valor actual', v: -3 }, { k: 'h', l: 'Nivel de un hechizo que le enseña otro espíritu', v: 20, min: 0 },
      { k: 'fa', l: 'Niveles de Fatiga que gasta en una magia', v: 1, min: 0 }], v => {
      const c = Math.max(-20, Math.min(20, Math.round(v.c))), coste = 10 * Math.max(Math.abs(c), Math.abs(c + 1)), mag = Math.ceil(ent(v.h) / 5);
      return { base: null, lineas: [linea('Puntos Daimónicos ganados:', Math.ceil(ent(v.n) / 5) + ' (nivel ÷ 5, hacia arriba).'), linea('Poder +1:', '5 puntos.'), linea('Característica de ' + sg(c) + ' a ' + sg(c + 1) + ':', coste + ' puntos (10 x coste de compra).'),
        linea('Aprender de otro espíritu:', 'el maestro cobra ' + mag + ' y al alumno le cuesta ' + 2 * mag + '; después, otra estación y ' + mag + ' para fijarlo.'),
        linea('Fatiga:', 'un Daimon paga 5 de Poder por nivel: ' + 5 * ent(v.fa) + '.')] };
    }, '1 punto fija 1 punto de experiencia o 1 magnitud de hechizo aprendido. Ejemplo del libro: de −3 a −2, 30 puntos.')
  ],
  'e-synthemata': () => [
    calc('Synthemata hermética: el hechizo (pp. 86-87)', [{ k: 'm', l: 'Poder del ser', v: 20, min: 0 }, { k: 'v', l: 'Versión', op: [['m', 'Synthemata (Momentánea)'], ['d', 'Lasting Synthemata (Diámetro)']] }, { k: 'n', l: 'Nivel del hechizo', v: 25, min: 0 }, { k: 'p', l: 'Penetración del hechizo que sigue (sin synthemata)', v: 0 }], v => {
      const d = v.v === 'd', n = ent(v.n), min = ent(v.m) + (d ? 5 : 0), bono = d ? Math.max(0, n - 5) : n;
      return { base: null, lineas: n < min ? [linea('No vale:', 'contra Poder ' + ent(v.m) + ' el nivel tiene que ser al menos ' + min + '.')] : [linea('Bono a la Penetración:', '+' + bono + (d ? ' a todo lo que lance mientras dure.' : ' al hechizo lanzado justo después.')), linea('Penetración total:', String(v.p + bono))] };
    }, 'El ser nota el hechizo si se lanza en su presencia.'),
    calc('Qué synthemata puede revelar un espíritu (p. 87)', [{ k: 'm', l: 'Poder del espíritu dominado', v: 30, min: 0 }], v => ({ base: null, lineas: [linea('Guía:', 'conoce las de otros cuyo Poder sume ' + ent(v.m) + ' o menos, y ninguno de más de ' + dec(ent(v.m) / 2) + '.')] }),
      'Con la synthemata revelada no cuenta el Nombre Oculto al investigarla.'),
    enlace('La investigación en el laboratorio (Muto + Vim… − Nombre Oculto) está en', '#misterios--synthemata-h', 'Los Misterios: Synthemata Hermética'),
    enlace('Intuir e investigar con Synthemata Magia:', '#misterios--synthemata', 'Los Misterios: Synthemata')
  ],
  'e-talisman': () => [
    calc('Abrir un talismán compuesto (p. 89)', [{ k: 'mt', l: 'Teoría Mágica', v: 6, min: 0 }, { k: 'n', l: 'Componentes', v: 6, min: 0 }, { k: 'max', l: 'Peones del componente más caro', v: 12, min: 0 }, { k: 'sum', l: 'Peones sumando todos los componentes', v: 59, min: 0 }], v => {
      const lim = 2 * ent(v.mt);
      return { base: null, lineas: [linea('Peones por estación:', lim + ' (2 x Teoría Mágica).'), linea('Componentes:', ent(v.n) <= ent(v.mt) ? ent(v.n) + ', dentro del límite (' + ent(v.mt) + ').' : 'demasiados: como mucho ' + ent(v.mt) + '.'),
        linea('Con el componente más caro:', ent(v.max) + (ent(v.max) <= lim ? ' peones: puede.' : ' peones: no puede.')), linea('Sumando todos:', ent(v.sum) + (ent(v.sum) <= lim ? ' peones: puede.' : ' peones: no puede.'))] };
    }, 'Ejemplo de Dolorosa (bastón): Teoría Mágica 6, 12 peones: paga la piedra semipreciosa (12). Con el Gran Talismán puede añadir componentes al reabrirlo, con una sola sintonía por estación.')
  ],
  'e-numerologia': () => [
    calc('Memorismos (Rotes): laboratorio e invocación (pp. 91-93)', [{ k: 't', l: 'Técnica', v: 14 }, { k: 'f', l: 'Forma', v: 12 }, { k: 'i', l: 'Inteligencia', v: 3 }, { k: 'mt', l: 'Teoría Mágica', v: 6 }, { k: 'ar', l: 'Aritmética (Artes Liberales)', v: 6, min: 0 },
      { k: 'l', l: 'Libro de Numerología', op: [[0, 'Sin libro'], [4, 'Menor (+4)'], [8, 'Mayor (+8)']], v: 4 }, { k: 'a', l: 'Aura al inventar', v: 5 }, { k: 's', l: 'Resistencia', v: 1 }, { k: 'a2', l: 'Modificador del aura al invocar', v: -12 },
      { k: 'co', l: 'Consulta el libro al invocar (+1 asalto)', chk: true }, { k: 'n', l: 'Nivel del memorismo', v: 10, min: 0 }, { k: 'p', l: 'Bono de Penetración', v: 0 }], v => {
      const ar = ent(v.ar), lib = Math.min(Number(v.l), ar), lab = v.t + v.f + v.i + v.mt + Math.min(ar, ent(v.mt)) + lib + v.a, punt = v.s + v.t + v.f + ar + (v.co ? lib : 0) + v.a2, tot = Math.ceil(punt / 2), n = ent(v.n);
      return { base: null, lineas: [linea('Total de Laboratorio:', String(lab)), linea('Nivel máximo de memorismo:', String(Math.max(0, Math.ceil(lab / 5)))), linea('Puntuación y Total de Lanzamiento:', punt + ' → ' + tot + (tot >= n ? ': funciona.' : ': no llega al nivel ' + n + '.')),
        linea('Penetración:', String(tot - n + v.p))] };
    }, 'Sin dado ni fatiga, en silencio e inmóvil. El libro suma como mucho la Aritmética. Ejemplo de Numera: Total 50 (nivel máximo 10); en la iglesia, 21 → 11. Aquí se redondea hacia arriba, como dice TMRE.'),
    calc('Memorismos en una estación (p. 93)', [{ k: 'lab', l: 'Total de Laboratorio', v: 50 }, { k: 'x', l: 'Suma de niveles copiados de Textos de Laboratorio', v: 25, min: 0 }, { k: 'y', l: 'Suma de niveles inventados', v: 10, min: 0 }], v => {
      const p = ent(v.x, 100000) + 2 * ent(v.y, 100000);
      return { base: null, lineas: [linea('Puntos necesarios:', p + ' (texto: el nivel; inventado: el doble).'), linea('Resultado:', p <= v.lab ? 'caben en una estación.' : 'no caben: sobran ' + (p - v.lab) + ' puntos.')] };
    }, 'Todos de la misma Técnica y Forma. Ejemplo: 10 + 10 + 5 copiados y uno nuevo de 10 = 45 ≤ 50.'),
    enlace('Versión de «Cultos Mistéricos» (redondea hacia abajo):', '#misterios--numerologia', 'Los Misterios: Numerología')
  ],
  'e-geometria': () => [
    calc('Trazar una figura perfecta (p. 94)', [{ k: 'd', l: 'Destreza', v: 1 }, { k: 's', l: 'Profesión: escriba', v: 2 }, { k: 'fd', l: 'Cómo', op: [[15, 'A mano alzada (FD 15)'], [6, 'Con postes y cuerda (FD 6)']] }], v => ({ base: v.d + v.s, pifia: 1,
      res: vsFd(Number(v.fd), 'La figura es perfecta.', 'Imperfecta: lo sabe y puede volver a empezar.'), lineas: [linea('Factor de Dificultad:', String(v.fd) + '.')] }), 'Sin prisa puede ser una tirada simple; con estrés, una pifia solo se descubre tarde.'),
    calc('Trazar el círculo o anillo del hechizo (p. 94)', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'c', l: 'Concentración', v: 2 }], v => ({ base: v.i + v.c, pifia: 1, res: vsFd(6, 'Sigue trazando.', 'Pierde el trazo.'),
      lineas: [linea('Cada asalto:', 'Factor de Dificultad 6, a no más de 10 pasos por asalto.')] })),
    calc('Bonos de la geometría al lanzar (p. 94)', [{ k: 'l', l: 'Traza círculo, anillo o línea (+3)', chk: true, v: true }, { k: 'f', l: 'Figuras ceremoniales (+3)', chk: true, v: true }, { k: 'n', l: 'Nivel del hechizo', v: 30, min: 0 }], v => {
      const n = ent(v.n, 200), mag = Math.ceil(n / 5), b = (v.l ? 3 : 0) + (v.f ? 3 : 0), fig = ['círculo', 'círculo', 'triángulo', 'cuadrado', 'pentágono', 'hexágono'];
      return { base: null, lineas: [linea('Bono a la Puntuación de Lanzamiento:', '+' + b + '.'), ...(v.f ? [linea('Ceremonia:', 15 * mag + ' minutos; se inscribe un ' + (fig[Math.max(0, Math.min(mag, 6) - 1)]) + (mag > 6 ? ' y ' + (mag - 6) + ' componente' + (mag > 7 ? 's' : '') + ' más (velas, incienso, polvos…)' : '') + ', en 2 pasos de suelo liso.')] : [])] };
    }),
    calc('Alcance Línea: localizar el punto (pp. 94-95)', [{ k: 'p', l: 'Distancia en pasos', v: 10, min: 0 }, { k: 'i', l: 'Inteligencia', v: 3 }, { k: 'a', l: 'Artes Liberales (geometría)', v: 5 }], v => {
      let n = 1;
      while (n < 100 && 5 * (n + 1) * (n + 2) / 2 <= v.p) n++;
      const fd = Math.max(9, n);
      return { base: v.i + v.a, pifia: 1, res: t => (t >= fd ? 'Apunta bien.' : 'El punto se desvía ' + fd * (fd - t) + ' pasos (FD x lo que falta).'),
        lineas: [linea('Nivel de Distancia:', n + '. Factor de Dificultad: ' + fd + ' (mínimo 9).'), linea('Tiempo:', Math.ceil(fd / 3) + ' asaltos.')] };
    }, 'Si ve el punto, lanza como a Vista sin cálculo. Si pifia, pifia el hechizo. Ejemplo de Lineus: 10 pasos, FD 9, 3 asaltos; 3 + 5 + dado 4 = 12. La p. 95 pone Aritmética; la p. 94, geometría.'),
    calc('Comprobar si se puede perfeccionar un edificio (p. 96)', [{ k: 'p', l: 'Percepción', v: 1 }, { k: 'a', l: 'Artes Liberales (geometría)', v: 3 }, { k: 'fd', l: 'Factor de Dificultad (según las irregularidades)', v: 12 }], v => ({ base: v.p + v.a, pifia: 1,
      res: vsFd(v.fd, 'Lo resuelve.', 'No lo resuelve.'), lineas: [linea('Factor de Dificultad:', v.fd < 12 ? 'menos de 12: el hechizo lo perfecciona sin guía.' : String(v.fd))] }))
  ],
  'e-arquitectura': () => [
    calc('Espacios, componentes y colocación (pp. 97-99)', [{ k: 'm', l: 'Material de la estructura', op: [[2, 'Madera o tierra (x2)'], [3, 'Piedra blanda (x3)'], [4, 'Piedra dura (x4)']], v: 4 },
      { k: 's', l: 'Tamaño de la estructura', op: [[5, '5: habitación pequeña (3 x 3 pasos)'], [6, '6: habitación'], [7, '7: estructura (30 x 30 pasos)'], [8, '8: límite (100 pasos)'], [9, '9: límite x 10'], [10, '10: límite x 100']], v: 7 },
      { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'a', l: 'Artes Liberales (geometría)', v: 3 }], v => {
      const e = Number(v.m) * Number(v.s), fd = 6 + Number(v.s);
      return { base: v.i + v.a, pifia: 1, res: vsFd(fd, 'Los componentes quedan bien colocados.', 'Hay que recalcular y modificar la obra (de un día a un mes). Con pifia, no se nota hasta el desastre.'),
        lineas: [linea('Componentes:', v.s + ' iguales, con ' + e + ' espacios cada uno.'), linea('Vis para abrir cada uno:', e + ' peones (Teoría Mágica ' + Math.ceil(e / 2) + ' para abrirlo en una estación).'), linea('Factor de Dificultad de la colocación:', fd + ' (6 + Tamaño).')] };
    }, 'Ejemplos: torre de piedra dura (7): 28 peones, siete piezas, FD 13; arena de tierra (8): 16 espacios, ocho pilares, FD 14.'),
    calc('Bind the Mystical Structure (p. 98)', [{ k: 'h', l: 'Nivel del efecto más alto de los componentes', v: 50, min: 0 }, { k: 't', l: 'Tamaño de lo enlazado', op: [[0, 'Grupo o habitación'], [1, 'Estructura (+1 magnitud)'], [2, 'Límite (+2)']], v: 1 }], v => ({ base: null,
      lineas: [linea('Nivel mínimo del ritual:', String(nivelDe(ent(v.h) + 5, Number(v.t))) + ' (nivel ' + ent(v.h) + ' + 5' + (Number(v.t) ? ', +' + v.t + ' magnitud' + (Number(v.t) > 1 ? 'es' : '') : '') + ').')] }),
      'ReVi, Conexión Arcana obligatoria. Con requisito Muto las piezas se funden. Ejemplos: 50 en torre = 60; 34 = 44; 25 en arena = 40; 99 = 114; 84 en habitación = 89.'),
    calc('Aumentar un aura mágica: nivel del encantamiento (pp. 99-100)', [{ k: 'm', l: 'Aura máxima que alcanza (cada efecto da +1)', op: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [i, i + ' (Creo Vim ' + (30 + 5 * i) + ')']), v: 5 },
      { k: 't', l: 'Objetivo', op: [[2, 'Habitación'], [3, 'Estructura'], [4, 'Límite']], v: 2 }], v => {
      const b = 30 + 5 * Number(v.m);
      return { base: null, lineas: [linea('Nivel final:', String(nivelDe(b, 1 + Number(v.t)) + 14) + ' (base ' + b + ', Toque, objetivo, +14 por estar siempre activo).')] };
    }, 'Ejemplos: habitación hasta 5 = nivel 84; límite hasta 6 = nivel 99. Solo se puede encantar en una estructura.'),
    calc('Agrandar o encoger un aura o un regio (pp. 100-101)', [{ k: 'd', l: 'Diámetro actual (pasos)', v: 100, min: 0 }, { k: 'o', l: 'Qué hace', op: [['x', 'Doblar'], ['h', 'Partir por la mitad']], v: 'h' }, { k: 'n', l: 'Veces', v: 7, min: 0 },
      { k: 'i', l: 'Solo la interfaz entre niveles (+1 magnitud)', chk: true, v: true }, { k: 't', l: 'Objetivo', op: [[2, 'Habitación'], [3, 'Estructura'], [4, 'Límite']], v: 4 }], v => {
      const n = Math.max(1, ent(v.n, 30)), base = nivelDe(4, n - 1), fin = nivelDe(base, 1 + Number(v.t) + (v.i ? 1 : 0)) + 14, d = v.o === 'x' ? Math.max(0, v.d) * Math.pow(2, n) : Math.max(0, v.d) / Math.pow(2, n);
      return { base: null, lineas: [linea('Diámetro resultante:', dec(d) + ' pasos' + (v.o === 'h' && d < 1 && v.d > 0 ? ' (bajo 1 paso: se desprende)' : '') + '.'), linea('Guía base:', 'nivel ' + base + ' (Muto Vim 4, +1 magnitud por cada vez de más; requisito ' + (n > 1 ? (v.o === 'x' ? 'Creo' : 'Perdo') + ' y ' : '') + 'Terram en un regio).'),
        linea('Encantamiento siempre activo:', 'nivel ' + fin + ' (Toque, objetivo' + (v.i ? ', interfaz' : '') + ', +14).')] };
    }, 'El Magnified Regio (doblar, sin interfaz) es nivel 39. En el Closed Privacy (siete mitades) el libro pone base 35 y nivel 79; con la regla sale base 30 y nivel 74.'),
    calc('Conjunction of the Mystic Veils (p. 101)', [{ k: 'g', l: 'Puertas (una por sentido)', v: 2, min: 0 }], v => ({ base: null,
      lineas: [linea('Componentes:', 4 * ent(v.g) + ' (cuatro por puerta, en dos pilares).'), linea('Efecto:', 'Re(Mu)Vi 45 (base 15, +4 Conexión Arcana, +10 por usos sin límite). Colocación: FD 11.')] }))
  ]
};

export { CALC };
