/* Hábitat de las fichas con Poder del Bestiario (bestiarioasist.js), para el desplegable «Hábitat» de los reinos mágico, feérico,
   divino e infernal. Los libros no lo dan: está asignado leyendo el texto de cada ficha (dónde vive, dónde suele aparecer o a quién
   busca) y, cuando el texto no lo dice, lo que cuenta de ese ser el folclore. Una ficha puede tener varios. Los demonios que tientan o
   castigan a las personas van en «Ciudades, pueblos y casas»; los ángeles y los seres que van a donde se les necesite, en «Cualquier
   lugar». */

export const HABITATS = [
  ['bosque', 'Bosques'],
  ['montana', 'Montañas'],
  ['aguas', 'Aguas: mar, ríos, lagos y pantanos'],
  ['cielo', 'Cielo y aire'],
  ['subterraneo', 'Bajo tierra: cuevas, minas y tumbas'],
  ['campo', 'Campo abierto: campos, páramos, desiertos y caminos'],
  ['poblado', 'Ciudades, pueblos y casas'],
  ['cualquiera', 'Cualquier lugar'],
];

export const HABITAT = {
  // libro básico, cap. XIII
  'guardian-espectral': ['poblado'], 'lobo-magico': ['bosque'], 'dragon-stellatus': ['montana', 'cielo'], 'mateos': ['poblado'], 'tarlan': ['bosque'],
  'lord-marsyne': ['montana'], 'miguel': ['poblado'], 'polandrus': ['campo'], 'bartolome': ['poblado'], 'lupersus': ['bosque', 'campo'], 'seferiel': ['cualquiera'],
  // «Reinos de Poder: La Magia»
  'rpm-perro-magico': ['poblado'], 'rpm-aeolus': ['campo'], 'rpm-jabali-negro': ['aguas', 'bosque'], 'rpm-perro-negro': ['campo'], 'rpm-caladrius': ['cielo'],
  'rpm-gallo': ['poblado'], 'rpm-semental-camarga': ['aguas', 'campo'], 'rpm-pentele': ['campo'], 'rpm-pantera': ['bosque'], 'rpm-cuervo': ['cielo'],
  'rpm-salamandra': ['cualquiera'], 'rpm-ciervo': ['bosque'], 'rpm-ciervo-blanco': ['bosque'], 'rpm-buho': ['bosque'], 'rpm-ave-nefelococigia': ['cielo'],
  'rpm-gato-magico': ['poblado'], 'rpm-scitalis': ['campo'], 'rpm-varkos': ['montana'], 'rpm-arkliss': ['aguas'], 'rpm-polymathes': ['subterraneo'],
  'rpm-lindworm': ['montana'], 'rpm-flora-junco': ['aguas'], 'rpm-imago-zwergenstimme': ['subterraneo', 'montana'], 'rpm-espiritu-vanidad': ['poblado'],
  'rpm-adranus': ['montana'], 'rpm-rhenus': ['aguas'], 'rpm-al-meraya': ['campo'], 'rpm-brienz': ['aguas', 'montana'], 'rpm-aillwee': ['subterraneo'],
  'rpm-sir-giles': ['campo'], 'rpm-gigante-barcas': ['montana'], 'rpm-gigante-tipico': ['montana'], 'rpm-rok': ['cielo', 'montana'], 'rpm-atlante': ['aguas'],
  'rpm-renacido-cadaverico': ['subterraneo'], 'rpm-renacido-esqueletico': ['subterraneo'], 'rpm-mandragora': ['campo'], 'rpm-amiculum': ['cualquiera'],
  'rpm-kelpie': ['aguas'], 'rpm-elemental-tierra': ['subterraneo', 'montana'], 'rpm-elemental-agua': ['aguas'], 'rpm-elemental-aire': ['cielo'],
  'rpm-elemental-fuego': ['cualquiera'],
  // «Reinos de Poder: Feérico»
  'rpf-lamashtu': ['poblado'], 'rpf-lamia': ['poblado'], 'rpf-kubu': ['poblado'], 'rpf-el-hombre-de-negro-con-un-saco-en-la-espalda': ['poblado'],
  'rpf-gorgona': ['cualquiera'], 'rpf-mormo': ['poblado'], 'rpf-soldado-de-juguete': ['poblado'], 'rpf-ninfa-menor': ['bosque'], 'rpf-ghula': ['poblado'],
  'rpf-glanconer': ['campo'], 'rpf-centauro-hipocentauro': ['bosque', 'campo'], 'rpf-fachan': ['montana'], 'rpf-caballero-menor': ['campo'],
  'rpf-la-bestia-ladradora': ['bosque'], 'rpf-valquiria': ['campo', 'cielo'], 'rpf-montura-de-lobo': ['cielo', 'campo'], 'rpf-duendecillo': ['poblado'],
  'rpf-dama-blanca-dame-blanche': ['aguas'], 'rpf-noble-feerico-el-consejero-privado': ['poblado'], 'rpf-campeon-sir-excelsis': ['campo'], 'rpf-duende': ['bosque'],
  'rpf-cailleach-bheur-cally-berry': ['montana', 'cielo'], 'rpf-poludnica': ['campo'], 'rpf-kallikantzaro': ['subterraneo', 'poblado'], 'rpf-sabueso-feerico': ['bosque'],
  'rpf-kelpie-caballo-de-agua': ['aguas'], 'rpf-licho': ['bosque'], 'rpf-triton': ['aguas'], 'rpf-rey-selkie': ['aguas'], 'rpf-fuego-fatuo': ['aguas', 'campo'],
  'rpf-gran-lezi': ['bosque'], 'rpf-fauno': ['bosque'], 'rpf-satiro': ['bosque'], 'rpf-koerakoonlane': ['bosque'], 'rpf-enanos-gnomos-y-goblins': ['subterraneo', 'montana'],
  'rpf-gigante': ['montana'], 'rpf-gusanos-y-otros-dragones': ['subterraneo', 'aguas'],
  // «Realms of Power: The Divine»
  'rpd-abbas': ['cualquiera'], 'rpd-chalkydri': ['cielo'], 'rpd-asuryal': ['cualquiera'], 'rpd-azrael': ['cualquiera'], 'rpd-camuel': ['cualquiera'],
  'rpd-eiael': ['cualquiera'], 'rpd-gabriel': ['cualquiera'], 'rpd-kolazonta': ['cielo'], 'rpd-miguel': ['cualquiera'], 'rpd-midael': ['cualquiera'],
  'rpd-munkar-nakir': ['subterraneo'], 'rpd-nasir': ['campo'], 'rpd-samuil': ['cualquiera'],
  // «Realms of Power: The Infernal»
  'rpi-adramelech': ['poblado'], 'rpi-baal-peor': ['poblado'], 'rpi-bomburkhan': ['poblado'], 'rpi-druia': ['poblado'], 'rpi-gaap': ['poblado'],
  'rpi-guazzo': ['poblado'], 'rpi-hutriel': ['poblado'], 'rpi-lickspitten': ['poblado'], 'rpi-metathiax': ['poblado'], 'rpi-nitibus': ['poblado'],
  'rpi-valefar': ['poblado'], 'rpi-andrew': ['campo'], 'rpi-aqrab': ['poblado'], 'rpi-ataf': ['poblado'], 'rpi-berith': ['poblado'], 'rpi-bordelon': ['poblado'],
  'rpi-forcas': ['poblado'], 'rpi-olla-avaro': ['poblado'], 'rpi-nithael': ['poblado'], 'rpi-premnemosyne': ['poblado'], 'rpi-architectus': ['poblado'],
  'rpi-bael': ['poblado'], 'rpi-fimus': ['campo'], 'rpi-gavi': ['poblado'], 'rpi-golab': ['cualquiera'], 'rpi-gourmand': ['poblado'], 'rpi-hulikang': ['poblado'],
  'rpi-mahonin': ['cielo'], 'rpi-morrighu': ['campo', 'cielo'], 'rpi-naonhaithya': ['cielo'], 'rpi-rahab': ['aguas'], 'rpi-sabaoth': ['cielo'],
  'rpi-thaphaboath': ['bosque'], 'rpi-xaphan': ['cielo', 'campo'], 'rpi-perro-bicefalo': ['campo'], 'rpi-corcel-demoniaco': ['campo'], 'rpi-malachi': ['poblado'],
  // «El Tribunal de Iberia»
  'tdi-cuelebre': ['subterraneo', 'aguas'], 'tdi-pataricos': ['montana', 'bosque'], 'tdi-serenas': ['aguas'], 'tdi-hashim': ['bosque', 'montana', 'cielo'],
  'tdi-nasnas': ['campo'], 'tdi-nuberu': ['cielo', 'montana'],
  // «Alianzas» (habitantes de la alianza)
  'perro-virtuoso': ['poblado'], 'gato-familiar': ['poblado'], 'guardian-espectral-alianzas': ['poblado'],
  // «Casas de Hermes: Castas» (Casa Tremere)
  'htl-legionario': ['campo'], 'htl-catafracto': ['campo'], 'htl-veela': ['subterraneo'], 'htl-moro': ['campo'], 'htl-lobo-blanco': ['bosque', 'montana'],
  'htl-buho-halcon': ['cielo'],
};
