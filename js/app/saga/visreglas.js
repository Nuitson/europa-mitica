/* Las reglas especiales de algunas fuentes de vis de «Alianzas» (cap. VI), con el texto del libro y, donde el libro pide una
   tirada, un botón para hacerla. Solo recuerdan: no cambian los peones ni las cuentas. Las frases se sacaron de visfuentes.js. */
import { h } from '../base.js';
import { anotaTirada } from './registrotiradas.js';

export const VIS_REGLAS = {
 "manzanas-de-las-hesperides": {
  "t": [
   "Si no se deja que al menos tres manzanas se descompongan en el lugar en el que caen del árbol para que así abonen sus raíces, se tiene que tirar un dado de estrés con tantos dados de pifia como manzanas falten. Por cada pifia, el árbol producirá a partir de ese momento (y para siempre) una manzana menos al año."
  ],
  "tir": {
   "tipo": "pifias",
   "lab": "Manzanas que faltan (de las tres que se dejan)"
  }
 },
 "taller-de-la-alianza": {
  "t": [
   "El uso sutil de la magia espontánea de Perdo en el entorno de la alianza puede hacer que los trabajos de mantenimiento aumenten, y así se consiga aumentar de forma indirecta la vis acumulada en el taller, sin embargo, lo normal es que los magi en su sano juicio no vean bien utilizar la magia para dañar su alianza; si se dedica tiempo a romper cosas a lo largo de un año, suma un dado de estrés al total de vis disponible en el taller, teniendo en cuenta que una pifia puede significar un desastre que perjudique el funcionamiento del día a día en la alianza, que los habitantes se den cuenta de que se están destruyendo las cosas a propósito o las dos cosas a la vez."
  ],
  "tir": {
   "tipo": "dado",
   "lab": "Si se han roto cosas a propósito este año, se suma un dado de estrés"
  }
 },
 "arroyo-cristalino": {
  "t": [
   "Esto requiere una tirada de Fuerza + Concentración contra un Factor de Dificultad de 15, debido a la baja temperatura del agua y la fuerza de la corriente. Si el magus está protegido contra el frío, el Factor de Dificultad se reduce a 9. Si la tirada de Concentración falla, ya no se puede recolectar vis esa noche."
  ],
  "tir": {
   "tipo": "fd",
   "lab": "Fuerza + Concentración",
   "fd": 15,
   "alt": "El magus está protegido contra el frío",
   "fdAlt": 9
  }
 },
 "repugnante-regalo-de-la-pradera-infecta": {
  "t": [
   "Todo aquel que quiera permanecer más de un instante en la pradera tiene que hacer una tirada de Vitalidad contra un Factor de Dificultad de 6 para evitar las arcadas."
  ],
  "tir": {
   "tipo": "fd",
   "lab": "Vitalidad",
   "fd": 6
  }
 },
 "piedra-de-la-muerte": {
  "t": [
   "Si en cada uno de los diez días en los que el sol permanece en el decano se sacrifica un animal, durante la puesta de sol del último día se forma vis Perdo a partir de la sangre. Cada sacrificio se debe llevar a cabo durante la aparición de Saturno en el firmamento. Para determinar el momento adecuado hay que superar una tirada de Inteligencia + Artes Liberales (Astronomía) contra un Factor de Dificultad de 12."
  ],
  "tir": {
   "tipo": "fd",
   "lab": "Inteligencia + Artes Liberales (Astronomía)",
   "fd": 12,
   "veces": 10
  }
 },
 "ganso-de-oro": {
  "t": [
   "Sin embargo, el pájaro ha de ser identificado rápidamente: cada huevo de oro que pone después del primero disminuye la vis del ganso en un peón."
  ]
 },
 "rabel-de-reginald": {
  "t": [
   "Cuando el instrumento se toca frecuentemente por un intérprete de cierta calidad (tiene que tener una puntuación en Música de 6 o más), la vis Imaginem se acumula en las cerdas del arco. La vis se puede recolectar cuando las cerdas del arco se cambian, lo que suele hacerse una vez al año para mantener adecuadamente el instrumento. La cantidad de vis que se acumula en una estación va en función de la puntuación de Música del intérprete y su Presencia."
  ]
 },
 "cueva-de-la-magia": {
  "t": [
   "Si se coloca alrededor del círculo un peón de vis de cada una de las siguientes Artes: Creo, Perdo, Rego, Muto e Intellego, y se dejan allí durante toda una estación, se forma vis Vim en el centro del círculo. Al final de la estación se pueden recoger tanto los peones recién creados de Vim, como los peones de las Técnicas, o bien, se pueden dejar la vis de las Técnicas para que continúen generando vis Vim."
  ]
 },
 "cuenco-de-san-swithun": {
  "t": [
   "Si esa noche se llena el recipiente con agua, al día siguiente se consigue cierta vis, sin embargo, si es la lluvia nocturna la que llena el cuenco, se dobla la producción de vis."
  ]
 },
 "auberge": {
  "t": [
   "La comida de los magi contiene vis Vim; el número de peones depende de las semanas completas que hayan estado en el Auberge."
  ]
 }
};

/* the box of the rule of the source with key lib (null when it has none) */
export function reglaVis(lib) {
  const r = VIS_REGLAS[lib];
  if (!r) return null;
  const out = h('div', { class: 'vis-regla' }, r.t.map(t => h('p', { class: 'fh', text: t })));
  const z = r.tir;
  if (!z) return out;
  const res = h('p', { class: 'note', 'aria-live': 'polite' });
  const num = h('input', { type: 'number', step: '1', class: 'fa-n', 'aria-label': z.lab, value: z.tipo === 'pifias' ? '1' : '0', min: z.tipo === 'pifias' ? '1' : null });
  const alt = z.alt ? h('input', { type: 'checkbox' }) : null;
  const tirar = async () => {
    const { estres } = await import('./combate.js');
    const n = Math.round(Number(num.value) || 0);
    if (z.tipo === 'pifias') {
      const d = estres(Math.max(1, n)), p = (d.dados || []).filter(x => x === 0).length;
      anotaTirada({ n: 'Vis: dados de pifia', d: d, total: p });
      res.textContent = 'Tirada: ' + d.txt + ' → ' + (d.pifia ? p + (p === 1 ? ' pifia: a partir de ahora el árbol da una manzana menos al año' : ' pifias: a partir de ahora el árbol da ' + p + ' manzanas menos al año') : 'sin pifias: el árbol sigue igual') + '.';
    } else if (z.tipo === 'dado') {
      const d = estres(1);
      anotaTirada({ n: 'Vis: tirada', d: d, total: d.pifia ? 0 : d.v });
      res.textContent = 'Tirada: ' + d.txt + ' → ' + (d.pifia ? 'pifia: un desastre en el día a día de la alianza, o los habitantes se dan cuenta (o las dos cosas).' : '+' + d.v + (d.v === 1 ? ' peón' : ' peones') + ' de vis en el taller.');
    } else {
      const fd = alt && alt.checked ? z.fdAlt : z.fd, veces = z.veces || 1, L = [];
      let ok = 0;
      for (let i = 0; i < veces; i++) { const d = estres(1), t = d.pifia ? 0 : d.v + n, b = !d.pifia && t >= fd; anotaTirada({ n: 'Vis: tirada', d: d, total: t, fd: fd, exito: b }); if (b) ok++; L.push((veces > 1 ? (i + 1) + ': ' : '') + d.txt + (d.pifia ? '' : ' + ' + n + ' = ' + t) + (b ? ' supera' : ' falla')); }
      res.textContent = 'Factor de Dificultad ' + fd + '. ' + L.join('; ') + (veces > 1 ? '. ' + ok + ' de ' + veces + (ok === veces ? ': se forma la vis.' : ': no se forma la vis.') : '.');
    }
  };
  out.appendChild(h('div', { class: 'fld-row' }, [z.tipo === 'dado' ? h('p', { class: 'fh', text: z.lab + '.' }) : h('label', { class: 'fld' }, [h('span', { class: 'fl', text: z.lab }), num]),
    alt ? h('label', { class: 'chk' }, [alt, h('span', { text: z.alt + ' (Factor de Dificultad ' + z.fdAlt + ')' })]) : null,
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: tirar }, z.tipo === 'fd' ? (z.veces ? 'Tirar las ' + z.veces + ' tiradas' : 'Tirar') : 'Tirar el dado de estrés'))]));
  out.appendChild(res);
  return out;
}
