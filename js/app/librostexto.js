/* Los libros que se leen enteros con un solo visor (saga/librotexto.js): #<ruta> y #<ruta>--<pestaña>. Solo los datos: los usan el índice
   (tree.js), la portada (views.js), el buscador y main.js sin cargar lo de la saga. Un libro nuevo es una entrada aquí y sus archivos en
   FILES de sw.js. Cada uno: ab (su abreviatura en data/libros.json), pre (data/<pre>-<grupo>.json y saga/<pre>calc_<grupo>.js), t (título),
   blurb, en: true si el texto está en inglés (con el idioma «Castellano», data/es/<pre>-<grupo>.json) y grupos [letra, nombre, con calculadoras]. */
export const LIBROS_TEXTO = {
  'misterios-hermeticos': { ab: 'TMRE', pre: 'tm', t: 'Los Misterios, edición revisada', en: true,
    blurb: 'El libro «The Mysteries, Revised Edition» (en inglés) con calculadoras: las Iniciaciones, las magias comunes de los cultos, la alquimia y la astrología herméticas, la adivinación, los espíritus, la teúrgia, el Gran Talismán, la aritmética, los sueños, la magia mercuriana y los cultos mistéricos.',
    grupos: [['a', 'Los Misterios', true], ['b', 'Magias comunes', true], ['c', 'Alquimia y astrología', true], ['d', 'Adivinación y espíritus', true], ['e', 'Teúrgia, talismán y aritmética', true], ['f', 'Sueños y magia mercuriana', true], ['g', 'Los cultos', true]] },
  'reino-feerico': { ab: 'RoP:F', pre: 'rf', t: 'Reinos de Poder: Feérico',
    blurb: 'El libro «Reinos de Poder: Feérico» con calculadoras: qué son las hadas y las auras feéricas, los viajes a Arcadia, Elíseo y Eudokia, los toques de lo feérico y los relatos.',
    grupos: [['a', 'El reino feérico', true], ['b', 'Arcadia y otros lugares', true], ['c', 'Toques de lo feérico', true], ['d', 'Relatos feéricos', true]] },
  'aprendices': { ab: 'App', pre: 'ap', t: 'Aprendices',
    blurb: 'El libro «Aprendices» con calculadoras: los niños como personajes, el Don sin entrenar, encontrar y enseñar a un aprendiz, y el paso a magus.',
    grupos: [['a', 'Infancia', true], ['b', 'Nacer con el Don', true], ['c', 'El aprendizaje', true], ['d', 'Hacerse magus', true]] },
  'magia-antigua': { ab: 'AnM', pre: 'an', t: 'Magia Antigua',
    blurb: 'El libro «Magia Antigua» con calculadoras: los secretos perdidos que un magus puede encontrar e integrar en la teoría hermética.',
    grupos: [['a', 'Lenguaje de Adán', true], ['b', 'Necromancia cananea', true], ['c', 'Defixio', true], ['d', 'Fertilidad', true], ['e', 'Grigori', true], ['f', 'Herón', true], ['g', 'Hespérides', true], ['h', 'Hiperbórea', true], ['i', 'Runas', true]] },
  'magia-limitrofe': { ab: 'HMRE', pre: 'hm', t: 'Magia Limítrofe',
    blurb: 'El libro «Magia Limítrofe» con calculadoras: elementalistas, brujas, gruagachan, brujos ilustrados, caminantes nocturnos y vitkir, y cómo integrar su magia.',
    grupos: [['a', 'Reglas y elementalistas', true], ['b', 'Brujas', true], ['c', 'Gruagachan', true], ['d', 'Brujos ilustrados', true], ['e', 'Caminantes nocturnos', true], ['f', 'Vitkir', true]] },
  'magia-rival': { ab: 'RM', pre: 'rv', t: 'Magia Rival',
    blurb: 'El libro «Magia Rival» con calculadoras: las tradiciones que pueden plantar cara a la Orden de Hermes.',
    grupos: [['a', 'Amazonas', true], ['b', 'Hermandad de Augusto', true], ['c', 'Muspelli', true], ['d', 'Soqotra', true]] },
  'iberia': { ab: 'TdI', pre: 'ib', t: 'El Tribunal de Iberia',
    blurb: 'El libro «El Tribunal de Iberia», entero: su historia, sus gentes y sus reinos, con alianzas, auras y lugares de poder.',
    grupos: [['a', 'Historia'], ['b', 'Pobladores'], ['c', 'Portugal'], ['d', 'León y Galicia'], ['e', 'Castilla'], ['f', 'Navarra'], ['g', 'Aragón'], ['h', 'Al-Ándalus'], ['i', 'Código']] },
};
