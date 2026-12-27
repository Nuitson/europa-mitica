/* Calculadoras de Magia Antigua: magia de la fertilidad (p. 54-64). */
import { calc, linea } from './tradiciones.js';
import { tirada, avance } from './ancalc_a.js';

const pos = n => Math.max(0, Math.floor(n));

export const CALC = {
  'd-culto': () => [
    avance('Integrar la magia de la fertilidad (p. 54)', [[15, 'Habilidad Conocimiento Fertilidad'], [35, 'Magia de la Fertilidad Ritual']],
      { extra: 'Crear su propio fetiche (5 puntos, p. 58)' }),
    tirada('Conocimiento Fertilidad (pp. 55-56)', [
      { k: 'q', l: 'Qué averigua', op: [['emb', 'Embarazo y fecha de parto: 3'], ['rel', 'Si dos están emparentados: 3'], ['fer', 'Si es fértil: 12'], ['ojo', 'Fecha con el Ojo de la Partera: 3']] },
      { k: 'per', l: 'Percepción', v: 0 }, { k: 'cf', l: 'Conocimiento Fertilidad', v: 0, min: 0 },
      { k: 'gen', l: 'Parentesco: generaciones de separación', v: 0, min: 0 }, { k: 'ex', l: 'Parentesco: relación exacta (+3)', chk: true }, { k: 'sub', l: 'Sin que se note (+3)', chk: true }
    ], v => {
      let fd = v.q === 'fer' ? 12 : 3;
      if (v.q === 'rel') fd += pos(v.gen) + (v.ex ? 3 : 0);
      return { mod: v.per + v.cf, fd: fd + (v.sub && v.q !== 'ojo' ? 3 : 0) };
    }, { dado: 'escrito', nota: 'Abuelo y relación exacta: 3 + 2 + 3 = 8. Con Ritual de Longevidad no se es fértil.' }),
    tirada('El Camino de César: ¿sobrevive el niño? (p. 57)', [
      { k: 'vit', l: 'Vitalidad del niño (antes del −4)', v: 0 }, { k: 'm', l: 'Meses que faltaban para nacer', v: 1, min: 0 }
    ], v => ({ mod: v.vit - 4, fd: 3 + 3 * pos(v.m), ok: 'Sobrevive.', mal: 'Muere.' }), { nota: 'Un feto de ocho meses (falta uno): Factor 6.' })
  ],

  'd-ritual': () => [
    calc('Puntos de un Ritual de Fertilidad (pp. 56-58)', [
      { k: 'lab', l: 'Total de Laboratorio de Creo Corpus', v: 50, min: 0 }, { k: 'propio', l: 'Hijo de la propia maga', chk: true },
      { k: 'may', l: 'Virtudes y Defectos Mayores', v: 0, min: 0 }, { k: 'men', l: 'Virtudes y Defectos Menores', v: 4, min: 0 }, { k: 'don', l: 'El Don (3)', chk: true },
      { k: 'gen', l: 'Elegir el sexo (1)', chk: true, v: true }, { k: 'otr', l: 'Otros rasgos, generales o precisos', v: 0, min: 0 }
    ], v => {
      const max = Math.ceil(pos(v.lab) / (v.propio ? 5 : 10)), c = 3 * pos(v.may) + pos(v.men) + (v.don ? 3 : 0) + (v.gen ? 1 : 0) + pos(v.otr);
      return { base: null, lineas: [linea('Máximo de Puntos de Característica:', max + ' (1 por cada ' + (v.propio ? 5 : 10) + ' o fracción).'),
        linea('Coste:', c + (c > max ? ': no cabe.' : ': cabe.')), linea('Vis al realizarlo:', c + ' peones (normalmente Creo y Corpus).'),
        linea('Si se repite sin haber muerto el niño:', Math.ceil(c / 2) + ' Puntos de Informidad, y el niño nace con el Defecto Ritual de Fertilidad Corrupto.')] };
    }, 'Desarrollarlo lleva una estación; realizarlo, media hora.'),
    calc('Fetiche de fertilidad: bono de laboratorio (p. 58)', [
      { k: 'lab', l: 'Total de Laboratorio sin fetiche', v: 0 }, { k: 'des', l: 'Destreza de la madre', v: 0 }, { k: 'man', l: 'Manufactura de la madre', v: 0, min: 0 },
      { k: 'cf', l: 'Conocimiento Fertilidad del supervisor', v: 1, min: 0 }
    ], v => ({ base: null, lineas: [linea('Bono:', String(v.des + v.man + v.cf) + '.'), linea('Total de Laboratorio:', String(v.lab + v.des + v.man + v.cf) + '.')] }),
      'Solo para hijos de quien hizo el fetiche. Se supervisan tantas madres por estación como Liderazgo.')
  ],

  'd-cuevas': () => [
    tirada('Tiradas en las cuevas (pp. 59-64)', [
      { k: 'q', l: 'Qué', op: [['bus', 'Encontrar un sistema de cuevas (Percepción + Conocimiento de Área): 18'], ['pin', 'Arrancar una pintura (Destreza + Albañil): 15'],
        ['luc', 'Fecha de la cosecha de vis (Inteligencia + Artes Liberales): 9'], ['rem', 'Evitar el remolino (Fuerza + Nadar): 12'], ['gol', 'Golpes bajo el agua, cada minuto (Vitalidad + Nadar): 12'],
        ['llu', 'Diluvio del gusano, cada 10 minutos (Vitalidad): 12'], ['ter', 'Terror de la santa (rasgo Valiente): 12']] },
      { k: 'c', l: 'Característica (o rasgo)', v: 0 }, { k: 'hab', l: 'Habilidad', v: 0, min: 0 }
    ], v => {
      const F = { bus: [18], pin: [15, 'La pintura sale entera.', 'No la arranca (con pifia se destruye).'], luc: [9], rem: [12, 'Se libra.', 'Lo absorbe.'], gol: [12, 'Aguanta.', 'Herida de +15.'],
        llu: [12, 'Aguanta.', 'Pierde un nivel de Fatiga.'], ter: [12, 'Resiste.', 'Aterrorizado hasta el amanecer.'] }[v.q];
      return { mod: v.c + (v.q === 'llu' || v.q === 'ter' ? 0 : v.hab), fd: F[0], ok: F[1], mal: F[2] };
    }),
    calc('Pinturas en el laboratorio (p. 60)', [
      { k: 'lab', l: 'Total de Laboratorio', v: 0 }, { k: 'gal', l: 'Trabaja en la galería (+3, Creo Corpus)', chk: true }, { k: 'ret', l: 'Pinturas de fertilidad arrancadas (+1)', v: 0, min: 0 },
      { k: 'caz', l: 'Pinturas de caza (+1)', v: 0, min: 0 }
    ], v => {
      // como mucho tres pinturas: la galería cuenta como una
      let cupo = 3 - (v.gal ? 1 : 0);
      const r = Math.min(cupo, pos(v.ret)); cupo -= r;
      const c = Math.min(cupo, pos(v.caz)), b = (v.gal ? 3 : 0) + r + c;
      return { base: null, lineas: [linea('Total:', v.lab + b + ' (bono +' + b + ').')] };
    }, 'No más de tres pinturas. Las réplicas no sirven.')
  ]
};
