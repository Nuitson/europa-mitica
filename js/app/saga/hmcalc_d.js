/* Calculadoras de «Magia Limítrofe» (HMRE), grupo d (cap. 5, brujos ilustrados, pp. 89-115): CALC[id de pestaña] = () => [nodos]. La Intervención ya se tira en la ficha (crepusculoslim.js). */
import { calc, dec, linea, sg } from './tradiciones.js';
import { ent, nivelDe, info, tira } from './hmcalc_a.js';

const HERB = [[3, 'Curar: suma Herbalismo contra enfermedades · Veneno: sueño (6) · +2 a tiradas de fatiga'], [6, 'Curar: las heridas no empeoran un día · Veneno: herida leve (6) · ignora penalizaciones hasta herida media'],
  [9, 'Curar: Herbalismo × 2 a la recuperación · Veneno: herida media (9) · +3 al Aguante'], [12, 'Curar: × 3 a la recuperación · Veneno: herida grave (9) · ignora un nivel de fatiga'], [15, 'Curar: × 4 a la recuperación · Veneno: incapacitante (9) · +5 al Aguante'],
  [18, 'Curar: secuelas de enfermedad o lesión · Veneno: muerte (9) · característica física negativa a 0'], [21, 'Curar: crisis de envejecimiento importante · cura una herida media del veneno · característica física a +1'], [24, 'Curar: crisis de envejecimiento terminal · cura una herida incapacitante del veneno · característica física a +2']];

export const CALC = {
  'd-brujos': () => [
    calc('Entrenamiento con maestro (pp. 89-90)', [{ k: 'a', l: 'Años', v: 3, min: 0 }, { k: 'b', l: 'Veces «maestro hábil» (+50)', v: 0, min: 0 }, { k: 'm', l: 'Veces «pobremente entrenado» (−50)', v: 0, min: 0 }, { k: 'e', l: 'Puntos que van a encantamientos', v: 10, min: 0 }], v => {
      const px = Math.max(0, 30 * ent(v.a) + 50 * (ent(v.b) - ent(v.m))), e = Math.min(ent(v.e), px);
      return info([linea('Experiencia:', px + ' puntos.'), linea('Encantamientos:', 5 * e + ' niveles; quedan ' + (px - e) + ' puntos.')]);
    }),
    calc('Herbalismo mítico (pp. 92-93)', [{ k: 'fd', l: 'Efecto', op: HERB.map(([n, t]) => [n, n + ' · ' + t]), v: 9 }, { k: 'd', l: 'Dosis', v: 1, min: 1 }, { k: 'c', l: 'Veneno de contacto (+3)', chk: true }, { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'h', l: 'Herbalismo mítico', v: 4, min: 0 }], v => {
      const n = Number(v.fd), fd = n + ent(v.d, 1) - 1 + (v.c ? 3 : 0);
      return tira(v.i + v.h, fd, 'El preparado sirve (caduca en una estación).', 'No sirve. Una pifia puede envenenar.', [linea('Tarda:', dec(n / 3) + ' días.'), linea('Curando suma:', ({ 3: '+' + ent(v.h) + ' a resistir enfermedades.', 9: '+' + 2 * ent(v.h) + ' a la recuperación.', 12: '+' + 3 * ent(v.h) + ' a la recuperación.', 15: '+' + 4 * ent(v.h) + ' a la recuperación.' })[n] || 'nada (ver el efecto).')]);
    }),
  ],
  'd-magia': () => [
    calc('Lanzar un encantamiento (pp. 95-96)', [{ k: 't', l: 'Técnica limítrofe', v: 3, min: 0 }, { k: 'f', l: 'Forma limítrofe', v: 6, min: 0 }, { k: 'c', l: 'Comunicación', v: 2 }, { k: 'a', l: 'Aura', v: 0 }, { k: 'n', l: 'Nivel del encantamiento', v: 5, min: 0 },
      { k: 'm', l: 'Cómo', op: [['v', 'De memoria'], ['x', 'Leído del texto']] }, { k: 'q', l: 'Virtud o Defecto verbal', op: [['', 'Ninguno'], ['f', 'Encantamientos verbales fuertes'], ['d', 'Encantamientos verbales débiles']] }, { k: 'd', l: 'Dado simple (de memoria y sin estrés)', v: 0, min: 0 }], v => {
      const base = v.t + v.f + v.c + v.a, n = ent(v.n), div = v.q === 'd' ? 5 : v.m === 'v' ? (v.q === 'f' ? 1 : 2) : (v.q === 'f' ? 2 : 5);
      const res = t => { const x = t / div; return 'Total de encantamiento ' + dec(x) + ': ' + (x >= n ? 'sale sin Fatiga.' : n - x <= 10 ? 'sale y pierde 1 nivel de Fatiga.' : 'falla y pierde 1 nivel de Fatiga.'); };
      return { base, pifia: 1, res, lineas: [linea('Sin el dado:', dec(base) + ', dividido entre ' + div + ', contra ' + n + '.'), v.d > 0 && v.m === 'v' ? linea('Con el dado simple:', res(base + v.d)) : null].filter(Boolean) };
    }, 'En calma basta un dado simple; del texto, siempre de estrés. El libro no dice cómo redondear.'),
    calc('Buscar y leer en un formulario (p. 96)', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'l', l: 'Idioma', v: 4, min: 0 }, { k: 'n', l: 'Formularios', v: 1, min: 1 }, { k: 'm', l: 'Nivel del encantamiento', v: 10, min: 0 }, { k: 'p', l: 'Tu Puntuación de Lanzamiento', v: 8 }], v => {
      const fd = 9 + ent(v.n, 1) - 1, min = 2 * Math.ceil(ent(v.m) / 5) * (v.p <= 2 ? 4 : v.p < 4 ? 2 : 1), pifia = 1 + Math.max(0, 5 - ent(v.l));
      return { base: v.i + v.l, pifia: 1, res: t => (t >= fd ? 'Lo encuentra en 10 minutos.' : 'Tarda ' + 10 * Math.ceil(fd - t) + ' minutos más en encontrarlo.'),
        lineas: [linea('Sin el dado:', dec(v.i + v.l) + ' contra ' + fd + '.'), linea('Leerlo:', min + ' minutos.'), linea('Dados de pifia al lanzarlo del texto:', String(pifia))] };
    }),
    calc('Nivel de un amuleto o charta (pp. 97-98)', [{ k: 'b', l: 'Base', v: 1, min: 0 }, { k: 'd', l: 'Duración', op: [[0, 'Momentáneo'], [1, 'Solar'], [2, 'Lunar'], [3, 'Estación']], v: 3 }, { k: 'o', l: 'Objetivo', op: [[0, 'Individuo'], [1, 'Grupo'], [2, 'Línea de sangre'], [3, 'Estructura'], [4, 'Límite']], v: 4 }, { k: 'x', l: 'Magnitudes extra', v: 0, min: 0 }], v =>
      info([linea('Nivel del efecto:', String(nivelDe(ent(v.b, 0, 1000), Number(v.d) + Number(v.o) + ent(v.x, 0, 100))))]), 'El alcance es siempre Toque (ya en la base). Ejemplo «cosecha abundante»: 20.'),
    calc('Fabricar un amuleto o un charta (pp. 97-98)', [{ k: 'que', l: 'Dispositivo', op: [['a', 'Amuleto (una estación)'], ['c', 'Charta (una carga)']] }, { k: 't', l: 'Técnica', v: 4, min: 0 }, { k: 'f', l: 'Forma', v: 8, min: 0 }, { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'al', l: 'Artes Liberales', v: 4, min: 0 }, { k: 'a', l: 'Aura', v: 0 },
      { k: 'h', l: 'Horóscopo', op: [[0, 'Ninguno'], [5, 'Diario (+5)'], [10, 'De nacimiento (+10; Individuo, Grupo o Línea)']], v: 5 }, { k: 's', l: 'Magia de amuleto fuerte (+10)', chk: true }, { k: 'w', l: 'Amuletos o chartae débiles (−5)', chk: true }, { k: 'o', l: 'Otros (encantamiento similar…)', v: 0 }, { k: 'n', l: 'Nivel del efecto', v: 20, min: 0 }], v => {
      const lab = v.t + v.f + v.i + v.al + v.a + Number(v.h) + (v.s ? 10 : 0) - (v.w ? 5 : 0) + v.o, n = ent(v.n), ch = lab / 2;
      return info([linea('Total de Laboratorio:', String(lab)), v.que === 'a' ? linea('Cargas:', lab < n ? 'no se puede crear.' : Math.ceil((lab - n) / 5) + (lab === n ? ' (tiene que superar el nivel).' : '.'))
        : linea('Total de Charta:', dec(ch) + (ch >= n ? ': se crea (1 carga, ' + Math.ceil(n / 5) + ' horas más el horóscopo).' : ': no llega a ' + n + '.'))]);
    }, 'Sin horóscopo logrado el dispositivo no hace nada.'),
    calc('Horóscopo (p. 97)', [{ k: 't', l: 'Tipo', op: [[6, 'Diario: 6, una hora'], [9, 'De nacimiento: 9, un día']], v: 6 }, { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'al', l: 'Artes Liberales', v: 4, min: 0 }], v => tira(v.i + v.al, Number(v.t), 'Horóscopo hecho.', 'No lo logra.')),
    calc('Aprender, escribir y copiar (p. 98)', [{ k: 'lab', l: 'Total de Laboratorio (del profesor o tuyo)', v: 12, min: 0 }, { k: 'id', l: 'Idioma', v: 4, min: 0 }, { k: 'esc', l: 'Profesión (escriba)', v: 2, min: 0 }], v =>
      info([linea('Encantamientos aprendidos o inventados por estación:', 5 * ent(v.lab) + ' niveles.'), linea('Escribir:', 100 * ent(v.id) + ' niveles de encantamiento o ' + 20 * ent(v.id) + ' de dispositivo.'), linea('Copiar:', 300 * ent(v.esc) + ' de encantamiento o ' + 60 * ent(v.esc) + ' de dispositivo.')])),
    calc('Rogar a los poderes (pp. 98-99)', [{ k: 'p', l: 'Presencia', v: 1 }, { k: 'c', l: 'Suma de los Conocimientos (Reino) rogados', v: 3, min: 0 }, { k: 'n', l: 'Reinos rogados', v: 1, min: 1 }, { k: 'm', l: 'Modificador de aura (negativo)', v: -9 }, { k: 'l', l: 'Nivel del aura', v: 3, min: 0 },
      { k: 'x', l: 'Ruega a un reino distinto del aura (se divide por ella)', chk: true }], v => {
      const tope = Math.max(0, -v.m), l = ent(v.l, 1), base = v.p + v.c, pifia = 1 + ent(v.l) + ent(v.n, 1) - 1;
      return { base, pifia, res: t => { const x = Math.min(tope, Math.max(0, v.x ? Math.floor(t / l) : t)); return 'Ignora ' + x + ': el aura queda en ' + (sg(v.m + x) || '0') + '.'; },
        lineas: [linea('Sin el dado:', dec(base) + (v.x ? ', entre ' + l : '') + ' (tope ' + tope + ').'), linea('Dados de pifia:', String(pifia) + ' (aura y reinos de más).')] };
    }, 'Ejemplo de Giacomo (p. 99): 6 + 1 + 3 = 10 con −9: ignora 9. Con Magia en aura divina 3: 9 / 3 = 3, queda −6. No ayuda a la Penetración.'),
  ],
  'd-guias': () => [
    calc('Descubrir una maldición de Fortunam (pp. 101-102)', [{ k: 'p', l: 'Percepción', v: 1 }, { k: 'c', l: 'Conocimiento Mágico', v: 2, min: 0 }, { k: 'n', l: 'Nivel del encantamiento', v: 20, min: 0 }], v =>
      tira(v.p + v.c, 12 - Math.ceil(ent(v.n) / 5), 'Nota la maldición.', 'No la nota.'), 'Factor 12 − magnitud; algunos encantamientos dan el suyo.'),
    calc('«Sofocar la prolongada enfermedad» (p. 104)', [{ k: 'n', l: 'Nivel de tu encantamiento', v: 20, min: 0 }, { k: 't', l: 'Total de Lanzamiento del efecto (Habilidad: puntuación × 5)', v: 20, min: 0 }], v =>
      tira(ent(v.n) + 10, 2 * ent(v.t), 'El efecto baja una magnitud de Duración.', 'No le afecta.', null, false, 0), 'Dado de estrés sin pifia.'),
  ],
  'd-alternativas': () => [
    calc('Vis de una poción de alquimista (p. 114)', [{ k: 'n', l: 'Nivel del efecto base', v: 15, min: 0 }, { k: 'd', l: 'Dosis de más (como cargas)', v: 0, min: 0 }], v => info([linea('Peones de vis:', String(Math.ceil(ent(v.n) / 5) + ent(v.d)))])),
    calc('Aprendizaje de un sabio (p. 115)', [{ k: 'a', l: 'Años (3 a 5)', v: 4, min: 0 }], v => info([linea('Experiencia y hechizos:', 16 * ent(v.a) + ' puntos y ' + 8 * ent(v.a) + ' niveles.')])),
  ],
  'd-integrar': () => [
    calc('Objetos con cargas rápidos (p. 115)', [{ k: 'n', l: 'Nivel del efecto', v: 20, min: 0 }, { k: 't', l: 'Total de Laboratorio', v: 25 }], v =>
      info([linea('Resultado:', ent(v.n) <= v.t ? 'un objeto de una carga en ' + Math.ceil(ent(v.n) / 5) + ' horas.' : 'no puede: el nivel supera el Total de Laboratorio.')])),
  ],
};
