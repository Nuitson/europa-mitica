"""Hace data/historia.json: la historia de la Orden y los eventos históricos que salen en la Crónica (saga/cronica.js), con los
filtros «Historia de la Orden» y «Eventos históricos», el de Casa y el de Tribunal.

- La cronología de las Castas: el Apéndice de «Casas de Hermes: Castas» (pág. 152), que ya está en data/cronologia.json
  (lo hace herramientas/cronologia_castas.py). Se toma tal cual; solo se marcan como eventos históricos las fechas que no son
  de la Orden.
- La historia de cada Casa de «Casas de Hermes: Societates» y «Cultos Mistéricos». Esos libros no traen una cronología: las
  fechas salen del texto de sus capítulos (abajo, EVENTOS). El título es un resumen propio; el detalle es el párrafo del libro,
  que el script busca por un trozo de su texto y del que saca la página y la frase con la fecha.
- La historia hermética del Tribunal de Iberia (cap. III de «El Tribunal de Iberia») y eventos históricos de la Península
  (cap. II) y de los libros de las Casas.
- La historia del Tribunal de Provenza (cap. II de «Faith & Flame», con los Tribunales de 1207 y 1214, las alianzas caídas y la
  Cruzada Albigense, las fechas de sus alianzas y el cap. IX, Val-Negra). Ese libro no está traducido: el texto va en inglés
  (lo dice «libros» en historia.json) y la Crónica enlaza a la página de su PDF en inglés (libros/en/ff.pdf).
Cuando el libro solo da una fecha aproximada («a principios del siglo IX»), el evento lleva el año con el que se ordena y lo
que dice el libro («Principios del s. IX»), que es lo que se ve.

Uso: python herramientas/historia_orden.py [--ff RUTA]   (lee los PDF de libros/ con pdftotext; con --ff, el de «Faith & Flame»
     sale de RUTA en vez de libros/en/ff.pdf)
Texto de los libros (Holocubierta Ediciones y Atlas Games; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0. """
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = {'HoH:TL': 'es/hoh-tl', 'HoH:S': 'es/hoh-s', 'HoH:MC': 'es/hoh-mc', 'TdI': 'es/tdi', 'F&F': 'en/ff'}
for i, a in enumerate(sys.argv):
    if a == '--ff' and i + 1 < len(sys.argv): PDF['F&F'] = os.path.abspath(sys.argv[i + 1])
# la página impresa es la del PDF menos uno en los libros en castellano; en «Faith & Flame», la misma
DESFASE = {'HoH:TL': 1, 'HoH:S': 1, 'HoH:MC': 1, 'TdI': 1, 'F&F': 0}
# los libros cuyo texto no va en castellano: su lengua, para la Crónica, y su nombre por si no está en data/libros.json
OTRA_LENGUA = {'F&F': {'nombre': 'Faith & Flame: The Provençal Tribunal', 'lang': 'en'}}
TR_LIBRO = {'F&F': 'Provenza'}  # el Tribunal de todos los eventos de un libro
FUENTES = {
    'HoH:TL': '«Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0',
    'HoH:S': '«Casas de Hermes: Societates» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0',
    'HoH:MC': '«Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0',
    'TdI': '«El Tribunal de Iberia: Finis Terrae» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0',
    'F&F': '«Faith & Flame: The Provençal Tribunal» (Atlas Games; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0; sin traducir: el texto va en inglés',
}
CISMA = (1003, 1017)  # la Guerra del Cisma, como en la cronología de las Castas

# la página 63 del PDF de «El Tribunal de Iberia» mezcla el texto con un adorno en latín: el párrafo, copiado a mano
VAL_NEGRA = ('Ese mismo año, Flambeau se marchó junto con varios de sus seguidores hacia los Pirineos, donde entre los años 767 y 773 '
             'fundó la poderosa y mítica alianza de Val-Negra (antigua domus magna de la Casa Flambeau, constituida oficialmente en el 774), '
             'alrededor de la que se acabaría formando un Tribunal regional.')
# «Faith & Flame»: párrafos que el PDF corta con un recuadro o un cambio de columna, copiados a mano
FF_257 = ('The area remained mainly loyal to the Roman religion however until the great Bishop Sernin of Toulouse (Saint Saturnin) '
          'suffered martyrdom at the hands of the Roman priests, being dragged to death by a bull around the streets of the city in 257. '
          'After his inspirational death the power of the Cult of Mercury was broken in the city, and Toulouse converted to the new '
          'religion, becoming a flourishing center of Christianity.')
FF_462 = ('As the Roman Empire declined, the Visigoths settled the region. Arian heretics, the Visigoths served as Imperial foederati: '
          'barbarian troops stationed in defense of the empire. In return for military service, they were granted rights to settle in '
          'Narbonensis in 462. In 475 they relinquished their rights to Narbonensis east of the Rhone in exchange for recognition of their '
          'full independence. The Visigothic Kingdom was named Septimania, in honor of its seven cities. Toulouse became its capital and '
          'the whole region continued to bask in prosperity even as the Roman Empire collapsed.')
FF_773 = ('With the foundation of the Order of Hermes, magi traveled to Durenmar for the First Tribunal meeting. As the population of '
          'the order grew, regional Tribunals were established in 773. These regions had no definite borders, but were instead composed '
          'of covenants located in more or less the same parts of the world.\n\nMuch of the Hermetic activity in the Val-Negra Tribunal at '
          'this time focused on the Founder Flambeau’s war against the Moors in Iberia. He was the only Founder to live at Val-Negra, '
          'though Trianoma and Mercere would often visit.')
FF_778 = ('The Frankish Carolingian dynasty faced constant rebellion from the southern lords, and King Charlemagne crushed the resistance '
          'in 770 en route to Spain. On his return from campaigning against the Moors in 778, the great tragedy of the Pass of Roncevaux '
          'occurred.\n\nMoors ambushed and slaughtered Charlemagne’s rear guard in the mountain passes, and this still forms the basis of '
          'many of the great romances told by the troubadours. The death of Roland, Bishop Turpin, and the others is a tragic tale every '
          'child knows.')
FF_VIKINGOS = ('Initially, the magi of the Tribunal avoided the struggle, until tales of strange rune magicians forced them to act against '
               'the Norse wizards. The Vikings were not the only threat, for Marseilles was looted and burned by Arab pirates in 838, by '
               'Byzantine freebooters in 849, and later by a rapacious group of Normans who began raids from a base deep in the Camargue.'
               '\n\nThere were many Diedne covenants in Gascony, but in the struggle against the Norse rune wizards much resentment '
               'developed in House Flambeau at what was perceived as the passive role House Diedne had taken in the defense of the Tribunal.')
FF_RAIMUNDO = ('From the ninth century the counts of Toulouse were once again effectively independent of the distant Frankish throne. '
               'Their fortunes waxed and waned but reached their zenith with the rule of Raimond IV, count of St. Gilles and marquisate of '
               'Arelat (1093-1105). This period saw the flowering of Occitanian literature and the troubadour culture for which the region '
               'was to become famous.')
FF_LOMBERS = ('In 1165 a disputatio took place at Lombers, where the Cathars met with assembled churchmen. Unsurprisingly, the Cathars were '
              'found to be heretical, but they were allowed to depart in peace. In 1167 the Cathars formed their own “church hierarchy,” '
              'with five dioceses and a system of bishops and deacons.')

# [año, año final o None, 'orden' | 'historia', [Casas], título (resumen propio), libro, trozo del párrafo del libro, otros]
# otros: ft (la fecha que se ve, si es aproximada), tr (Tribunal), sig (párrafos siguientes que se añaden), d y pdf (el párrafo y
# su página, cuando no se puede sacar del PDF; f, la frase), desde y hasta (solo ese trozo del párrafo: desde True es desde el
# trozo buscado; para las listas que el PDF junta en un párrafo)
EVENTOS = [
    # «Casas de Hermes: Societates» — Flambeau
    [715, None, 'orden', ['Flambeau'], 'Nace Flambeau en una familia hidalga de Gascuña.', 'HoH:S', 'probablemente alrededor del 715', {'ft': 'h. 715'}],
    [732, None, 'historia', ['Flambeau'], 'Carlos Martel vence a los musulmanes en Poitiers, tras cruzar ellos los Pirineos y arrasar las tierras de la familia de Flambeau.', 'HoH:S', 'en la batalla de Poitiers (el 10 de octubre del 732)'],
    [767, 773, 'orden', ['Flambeau'], 'En el Primer Tribunal, Flambeau consigue que la Guerra de Magi entre en el Código, pese a la oposición de Guernicus.', 'HoH:S', 'al final aprobaron la inclusión de la Guerra de Magi en el Código'],
    [767, 773, 'orden', ['Flambeau'], 'Flambeau y sus seguidores fundan Val-Negra, en los Pirineos, frente a los saḥirs de al-Ándalus; se constituye en el 774.', 'TdI', None, {'tr': 'Iberia', 'd': VAL_NEGRA, 'pdf': 63}],
    [771, None, 'orden', ['Flambeau'], 'Flambeau usa su famosa amenaza contra el hechicero Varstus, en los Alpes italianos.', 'HoH:S', 'fue en el 771, y lo hizo junto a tres de sus seguidores'],
    [820, None, 'orden', ['Flambeau'], 'Flambeau, gastado por un mal ritual de longevidad, llega anciano y débil al año 820.', 'HoH:S', 'el Fundador llegó al año 820 siendo un hombre anciano y débil'],
    [*CISMA, 'orden', ['Flambeau'], 'Guerra del Cisma: el primus Entisimon reúne a la Casa Flambeau en Val-Negra; los milites llevan la vanguardia.', 'HoH:S', 'el primus Entisimon de la Casa Flambeau fue el primero en responder'],
    [1063, None, 'orden', ['Flambeau', 'Tytalus'], 'Gran Tribunal de 1063: tregua entre Flambeau y Tytalus por las tierras de los Diedne en Bretaña.', 'HoH:S', 'negociar una tregua en el Gran Tribunal de 1063'],
    # Jerbiton
    [729, None, 'orden', ['Jerbiton'], 'Nace Flavius, el futuro Jerbiton, en un valle de los Alpes.', 'HoH:S', 'El Fundador nació en un apartado valle alpino en el 729'],
    [729, None, 'historia', ['Jerbiton'], 'El emperador León III ordena destruir las imágenes de Cristo y de los santos.', 'HoH:S', 'que en el 729 había decretado que todas las imágenes'],
    [753, None, 'historia', ['Jerbiton'], 'El ejército imperial empieza a saquear los monasterios iconódulos.', 'HoH:S', 'En el año 753, el ejército imperial comenzó a saquear los monasterios iconódulos'],
    [763, None, 'orden', ['Jerbiton'], 'Muere Bernice de Tesalónica, que había aceptado entrar en la Orden, antes del Primer Tribunal.', 'HoH:S', 'murió en el año 763, antes de que llegara a celebrarse el Primer Tribunal'],
    [775, None, 'orden', ['Jerbiton', 'Tremere'], 'La Casa Tremere invade el Imperio de Oriente: mata a magi Jerbiton y les roba tesoros y fuentes de vis.', 'HoH:S', 'En el año 775, la Casa Tremere invadió el Imperio'],
    [*CISMA, 'orden', ['Jerbiton'], 'Guerra del Cisma: la Casa Jerbiton se retira a sus plazas fuertes hasta que los dos bandos se agotan.', 'HoH:S', 'Durante la guerra, los Jerbiton se retiraron a sus plazas fuertes'],
    # Tytalus
    [798, None, 'orden', ['Tytalus', 'Ex Miscellanea'], 'Pralix lleva ante Tytalus a la joven Hariste; él se enamora y se la arrebata como aprendiza.', 'HoH:S', 'En el año 798, Pralix'],
    [807, None, 'orden', ['Tytalus'], 'Tytalus sale de Fudarus vestido de leproso, se despide de su Casa y va a buscar a la reina de las hadas; nunca se le vuelve a ver.', 'HoH:S', 'En el 807, Tytalus salió de Fudarus'],
    [807, None, 'orden', ['Tytalus'], 'Tras la marcha de Tytalus, Hariste es la primera prima de la Casa y recoge su saber en las Analectas de Tytalus.', 'HoH:S', 'Tras su desaparición, Hariste se mudó a Fudarus'],
    [961, None, 'orden', ['Tytalus'], 'Kalliste lleva a los quaesitores las pruebas contra la prima Tasgillia, que es ejecutada por diabolismo.', 'HoH:S', 'Su enemistad terminó de forma abrupta en el 961'],
    [*CISMA, 'orden', ['Tytalus'], 'Guerra del Cisma: la prima Kalliste dirige la Casa Tytalus y muere el día de la batalla final, apuñalada por uno de los suyos.', 'HoH:S', 'la prima Kalliste encontró la muerte en la hoja de un cuchillo envenenado'],
    # Ex Miscellanea
    [800, None, 'orden', ['Ex Miscellanea', 'Tytalus'], 'Pralix, filia de Tytalus, caza al brujo Damhan-Allaidh y su ejército de hechiceros en Gran Bretaña: así nace la Casa Ex Miscellanea.', 'HoH:S', 'Resumiendo, Pralix, la filia de Tytalus', {'ft': 'Principios del s. IX'}],
    [925, None, 'orden', ['Ex Miscellanea'], 'Los saḥirs de Iberia entran en la Orden a través de la Casa Ex Miscellanea.', 'HoH:S', 'se unieron oficialmente en el 925', {'tr': 'Iberia'}],
    [1214, None, 'orden', ['Ex Miscellanea'], 'Tres Ex Miscellanea, magus rústico, es juzgado en el Tribunal de Provenza por tratar con mundanos.', 'HoH:S', 'En 1214, un magus rústico llamado Tres Ex Miscellanea', {'tr': 'Provenza'}],
    # «Casas de Hermes: Cultos Mistéricos» — Bjornaer
    [831, None, 'orden', ['Bjornaer'], 'En un Encuentro de la Casa, la anciana Birna da sus últimas instrucciones y desaparece convertida en una osa inmensa.', 'HoH:MC', 'en el año 831, la anciana Birna'],
    [950, None, 'orden', ['Bjornaer'], 'Hérisson, de la Casa Bjornaer, concluye que oponerse a la expansión de los hombres es contraproducente: destruyen lo que temen.', 'HoH:MC', 'En el siglo X, un miembro de la Casa Bjornaer llamado Hérisson', {'ft': 's. X'}],
    [999, None, 'orden', ['Bjornaer'], 'Encuentro de los Doce Años: la Orden teme romperse y la Casa Bjornaer se aísla en Crintera.', 'HoH:MC', 'En el Encuentro de los Doce Años del 999'],
    [1004, None, 'orden', ['Bjornaer'], 'Empiezan los ataques a la Casa Diedne; los Bjornaer que quedan fuera se refugian en Crintera.', 'HoH:MC', 'Cuando en 1004 comenzaron los ataques sistemáticos a la Casa Diedne'],
    [1167, None, 'orden', ['Bjornaer'], 'Se ve una Gran Bestia en el Encuentro de los Doce Años, presagio de lo que viene.', 'HoH:MC', 'La última vez que se vio una Gran Bestia fue durante el Encuentro de 1167'],
    [1168, None, 'historia', ['Bjornaer', 'Merinita'], 'Valdemar I de Dinamarca invade la isla de Rügen, donde está Crintera.', 'HoH:MC', 'la invasión de la isla de Rügen por el Rey Valdemar I de Dinamarca en 1168'],
    [1201, None, 'historia', ['Bjornaer'], 'Valdemar I conquista las provincias germanas vecinas de Rügen.', 'HoH:MC', 'seguido de la conquista, en 1201, de las provincias vecinas germanas'],
    [1203, None, 'orden', ['Bjornaer'], 'El agresivo Urgen deja de ser Primus Bjornaer; le sucede la sensata Falke.', 'HoH:MC', 'en el año 1203 dimitió como Primus'],
    # Criamon
    [770, None, 'orden', ['Criamon'], 'Muere Criamon, el primer Fundador en morir, pocos años después del Primer Tribunal.', 'HoH:MC', 'Criamon fue el primer Fundador en fallecer', {'ft': 'h. 770'}],
    # Merinita
    [767, None, 'orden', ['Merinita'], 'Merinita sale del bosque y se une en silencio a los Fundadores reunidos.', 'HoH:MC', 'en el año 767, cuando los Fundadores estaban reunidos'],
    [799, None, 'orden', ['Merinita'], 'Merinita no acude al Gran Tribunal: ha desaparecido; Quendalon dirige la Casa y, al irse con las hadas, deja a Myanar de Prima.', 'HoH:MC', 'Sus seguidores esperaban verla en el Gran Tribunal del 799', {'sig': 1}],
    [802, None, 'orden', ['Merinita'], 'Los seguidores de Myanar se rinden a Quendalon; los expulsan de la Casa y los acoge la Casa Bjornaer.', 'HoH:MC', 'se rindieron a Quendalon en el año 802'],
    [804, 806, 'orden', ['Merinita'], 'Según los seguidores de Myanar, ella, convertida en serpiente, ataca Irencillia.', 'HoH:MC', 'lideró los ataques producidos sobre Irencillia en el 804 y el 806'],
    [817, None, 'orden', ['Merinita'], 'Quendalon cuenta en el Gran Tribunal la guerra contra Myanar; nadie rebate su versión.', 'HoH:MC', 'Todos estos sucesos fueron anunciados en el Gran Tribunal del 817'],
    [817, None, 'orden', ['Merinita', 'Tytalus'], 'Quendalon se burla de cómo explican los Tytalus la desaparición de su Fundador: empieza la enemistad entre las dos Casas.', 'HoH:MC', 'Quendalon motivó la animadversión entre las Casas Merinita y Tytalus'],
    [931, 964, 'orden', ['Merinita'], 'Quendalon deja de verse en público y solo manda delegados a los Grandes Tribunales.', 'HoH:MC', 'Grandes Tribunales del 931 y el 964'],
    [997, None, 'orden', ['Merinita'], 'El Gran Tribunal elige Prima de la Casa Merinita a la joven Rhiannon, descendiente de Quendalon.', 'HoH:MC', 'Los Merinitae que acudieron al Gran Tribunal del año 997'],
    [1202, None, 'orden', ['Merinita'], 'La Prima Vinaria desaparece y deja el gobierno de la Casa Merinita a Handri.', 'HoH:MC', 'Vinaria desapareció en 1202'],
    [1209, None, 'orden', ['Merinita'], 'Vinaria regresa, sin interés por recuperar su cargo.', 'HoH:MC', 'Vinaria regresó en 1209'],
    # Verditius
    [799, None, 'orden', ['Verditius'], 'Verditius no vuelve a Durenmar: manda a su primer filius, Gelon, a las primeras reuniones del Gran Tribunal.', 'HoH:MC', 'Verditius nunca volvió a Durenmar'],
    [805, None, 'orden', ['Verditius'], 'El barco de Verditius naufraga frente a Córcega y lo capturan los descendientes de sus enemigos.', 'HoH:MC', 'A principios del siglo IX su barco naufragó', {'ft': 'Principios del s. IX'}],
    [*CISMA, 'orden', ['Verditius'], 'Guerra del Cisma: acusan a unos magi Verditius de vender armas mágicas a los dos bandos.', 'HoH:MC', 'unos cuantos magi Verditius fueron acusados de vender armas mágicas'],
    [1061, None, 'orden', ['Verditius'], 'La Orden prohíbe a los magi vender directamente sus objetos a los mundanos: la mayor amenaza para la Casa Verditius.', 'HoH:MC', 'en el año 1061, cuando la Orden dictaminó'],
    [1150, None, 'orden', ['Verditius'], 'La Casa descubre que Icilius, en Normandía, enseña a cualquiera a fabricar autómatas.', 'HoH:MC', 'Sobre la mitad del siglo XII', {'ft': 'Mediados del s. XII'}],
    [1219, None, 'orden', ['Verditius'], 'La Prima Imanitosi sucumbe a su Crepúsculo Final experimentando en su laboratorio.', 'HoH:MC', 'En septiembre del año 1219, la Prima Imanitosi'],
    # «El Tribunal de Iberia», cap. III: la historia hermética del Tribunal
    [778, None, 'orden', ['Flambeau'], 'Grimoald mata a Balaudos Petrocirios, caudillo de los vates astures, y sigue hacia el oeste.', 'TdI', 'en el solsticio de verano del 778 Grimoald acaba con Balaudos', {'tr': 'Iberia'}],
    [782, None, 'orden', ['Guernicus'], 'En Lucis, Ranemiro acoge la tregua entre la Orden y los tempestiarios galaicos y los vates astures: la primera acta regional de la Península.', 'TdI', 'En el 782, Ranemiro hospedó en Lucis el encuentro', {'tr': 'Iberia'}],
    [782, 800, 'orden', [], '«La Predicación»: primeras treguas y negociaciones con las tradiciones no herméticas de la Península.', 'TdI', 'Los eruditos herméticos señalan el año 782', {'tr': 'Iberia', 'sig': 1}],
    [794, None, 'orden', ['Diedne'], 'Un ritual de los magi de la Península arrasa el santuario de los tempestiarios en la costa asturiana; los que se unen a la Orden entran en la Casa Diedne.', 'TdI', 'Durante el equinoccio de primavera del 794', {'tr': 'Iberia'}],
    [800, None, 'orden', ['Guernicus', 'Flambeau'], 'Égica de Flambeau llega a Lucis para cumplir la sentencia del Gran Tribunal y solo halla ruinas: Ranemiro y Lucis han ascendido al reino divino.', 'TdI', 'durante la primavera del año 800', {'tr': 'Iberia'}],
    [801, None, 'orden', [], 'En Salionca, los magi de la Península acuerdan cómo pagar la multa del Gran Tribunal: la primera cláusula del Código Periférico de Iberia.', 'TdI', 'Salionca convocó una reunión en el 801', {'tr': 'Iberia'}],
    [822, None, 'orden', ['Tremere'], 'Somnus de Tremere reúne a los magi de la Península para fundar un Tribunal regional.', 'TdI', 'convocó a todos los magi peninsulares en el año 822', {'tr': 'Iberia'}],
    [865, None, 'orden', [], 'Un decreto del rey de Asturias empuja a magi asturianos hacia al-Ándalus; el Gran Tribunal no tiene quorum para crear el Tribunal de Iberia.', 'TdI', 'El decreto del rey de Asturias', {'tr': 'Iberia'}],
    [870, 871, 'orden', [], 'Primera tregua de la Orden con los saḥirs, que el Tribunal del Rin valida en el 871.', 'TdI', 'la Orden firmó la primera tregua con ellos', {'tr': 'Iberia'}],
    [898, None, 'orden', [], 'Gran Tribunal: los magi de al-Ándalus y de los reinos cristianos se ponen de acuerdo para formar el Tribunal de Iberia.', 'TdI', 'accedieron a acudir al Gran Tribunal del 898', {'tr': 'Iberia'}],
    [899, None, 'orden', ['Guernicus'], 'Primer Tribunal de Iberia, en Campus Stellae, con Baldiccione como Praeco.', 'TdI', 'En el 899 se celebró el primer Tribunal de Iberia', {'tr': 'Iberia'}],
    [925, None, 'orden', [], 'La Orden acepta no ocupar África en trescientos años: la cláusula de los saḥirs.', 'TdI', 'en el 925 la Orden había aceptado no ocupar África', {'tr': 'Iberia'}],
    [930, None, 'orden', ['Ex Miscellanea'], 'Tras la destrucción del ribāṭ de al-ʿAbraj, los saḥirs se integran del todo en la Orden y aprenden la Parma Magica.', 'TdI', 'tras la destrucción del ribāṭ de al-ʿAbraj', {'tr': 'Iberia'}],
    [937, None, 'orden', ['Guernicus'], 'En el sanctum del Guernicus de Duresca aparecen las cartas de Baldiccione con el Fundador Guernicus: los manuscritos de Duresca.', 'TdI', 'en el 937 encontró unos pergaminos', {'tr': 'Iberia'}],
    [962, None, 'orden', ['Tytalus'], 'Salen a la luz las negociaciones del Praeco con el califa al-Ḥakam II, y la alianza cordobesa de al-Zahrāʾ es registrada.', 'TdI', 'en el 962: un miembro anónimo', {'tr': 'Iberia'}],
    [963, None, 'orden', [], 'Los jariyíes de Bayt al-Ḥikma son crucificados en Córdoba y la Orden saquea su alianza.', 'TdI', 'Los jariyíes fueron crucificados a finales de verano del 963', {'tr': 'Iberia'}],
    [969, None, 'orden', [], 'El Tribunal consigue usar la mezquita aljama de Córdoba para enseñar a los magi.', 'TdI', 'aprobó en el 969 el uso de la mezquita aljama', {'tr': 'Iberia'}],
    [976, None, 'orden', ['Mercere'], 'Un grupo de Boinas Rojas, con la maga Umm al-Kirām al-Merkeriyya, parte hacia África.', 'TdI', 'tras el Tribunal del 976 se envió a un grupo de Boinas Rojas', {'tr': 'Iberia'}],
    [1004, 1010, 'orden', ['Tremere', 'Diedne'], 'La violencia entre las Casas Diedne y Tremere impide el Tribunal de 1004; en 1010 los Tremere declaran la guerra a los Diedne.', 'TdI', 'en 1004 no pudo celebrarse el Tribunal', {'tr': 'Iberia'}],
    [1011, None, 'orden', ['Guernicus'], 'El Primus Guernicus convoca un Gran Tribunal extraordinario para acabar con la guerra.', 'TdI', 'convocó un Gran Tribunal extraordinario en 1011', {'tr': 'Iberia'}],
    [1018, None, 'orden', ['Flambeau'], 'En Duresca, un Tribunal sin quorum elige Praeco a Bruto de Flambeau, héroe de la Guerra del Cisma.', 'TdI', 'El Tribunal de 1018 fue un encuentro sin quorum', {'tr': 'Iberia'}],
    [1026, None, 'orden', [], 'El Tribunal de al-Ándalus elige el árabe clásico como lengua oficial.', 'TdI', 'En el Tribunal de 1026 se eligió como lengua oficial', {'tr': 'Iberia'}],
    [1081, None, 'orden', ['Jerbiton'], 'El Tribunal más largo de la historia de Iberia: todos los asistentes pierden su estación de estudio.', 'TdI', 'El Tribunal de 1081 contó con la presencia', {'tr': 'Iberia'}],
    [1123, None, 'orden', ['Mercere'], 'El Tribunal recibe la noticia de la destrucción de Aedes Iris.', 'TdI', 'El Tribunal de 1123 recibió la noticia', {'tr': 'Iberia'}],
    [1193, None, 'orden', [], 'Con los registros de los almohades, el Tribunal se reúne con el Tenens Invierno de la Orden.', 'TdI', 'el Tribunal de 1193 contó con la presencia', {'tr': 'Iberia'}],
    [1200, None, 'orden', ['Bonisagus'], 'Tribunal en ʿĂrābôt (Gerona), con ʿEzraʾ ben Šēlomoh al-Bonisagī como Praeco.', 'TdI', 'El Tribunal de 1200 se celebró', {'tr': 'Iberia'}],
    # «El Tribunal de Iberia», cap. II (Historia mítica)
    [711, None, 'historia', [], 'Los musulmanes invaden la Península.', 'TdI', 'durante la invasión de Iberia en el 711', {'tr': 'Iberia'}],
    [756, None, 'historia', [], 'Los omeyas gobiernan al-Ándalus como emires independientes de Bagdad.', 'TdI', 'Los omeyas gobernaron como emires independientes de Bagdad', {'tr': 'Iberia'}],
    [1085, None, 'historia', [], 'Alfonso VI de Castilla toma Toledo.', 'TdI', 'devolvió la capital de los antiguos visigodos a la corona de Castilla en 1085', {'tr': 'Iberia'}],
    [1086, None, 'historia', [], 'Los almorávides cruzan el estrecho y llaman al ŷihād.', 'TdI', 'en 1086 los almorávides cruzaron el estrecho', {'tr': 'Iberia'}],
    [1137, None, 'historia', [], 'El condado de Barcelona se une al reino de Aragón: nace la corona de Aragón.', 'TdI', 'el nacimiento de la corona de Aragón (1137)', {'tr': 'Iberia'}],
    [1143, None, 'historia', [], 'Alfonso VII reconoce la independencia de Portugal: nace el reino.', 'TdI', 'reconoció en 1143 la independencia del reino', {'tr': 'Iberia'}],
    [1147, None, 'historia', [], 'Los almohades toman Marrākeš.', 'TdI', 'pusieron cerco a Marrākeš y la tomaron en 1147', {'tr': 'Iberia'}],
    [1195, None, 'historia', [], 'Los cristianos pierden la batalla de Alarcos; el papa llama a la cruzada contra los almohades.', 'TdI', 'cuando en 1195 se perdió la batalla de Alarcos', {'tr': 'Iberia'}],
    [1212, None, 'historia', [], 'Batalla de las Navas de Tolosa: los ejércitos cristianos se reúnen en Toledo contra los almohades.', 'TdI', 'En 1212 se reunieron en Toledo los ejércitos de Poitou', {'tr': 'Iberia'}],
    # «Faith & Flame», cap. II (History & Culture), cap. III (el Tribunal de 1214), los capítulos de las alianzas y el IX (Val-Negra);
    # todos son del Tribunal de Provenza (TR_LIBRO)
    [257, None, 'historia', [], 'San Saturnino, obispo de Tolosa, muere arrastrado por un toro; se rompe el poder del Culto de Mercurio en la ciudad.', 'F&F', 'being dragged to death by a bull', {'d': FF_257, 'pdf': 7}],
    [462, None, 'historia', [], 'Los visigodos se asientan en la Narbonense como federados del Imperio; nace el reino de Septimania, con capital en Tolosa.', 'F&F', 'they were granted rights to settle in Narbonensis in 462', {'d': FF_462, 'pdf': 7}],
    [507, None, 'historia', [], 'Batalla de Vouillé: los francos de Clodoveo vencen a los visigodos y empieza el declive de Septimania.', 'F&F', 'In 507, at the Battle of Vouill'],
    [719, None, 'historia', [], 'Los moros atacan Septimania, toman Narbona y suben hasta Tolosa; el duque Odón los frena en el 721.', 'F&F', 'In 719 the Moors attacked Septimania'],
    [759, None, 'historia', [], 'Los francos conquistan Septimania; a finales del siglo VIII dominan también los Pirineos.', 'F&F', 'The Franks conquered Septimania in 759'],
    [778, None, 'historia', [], 'Roncesvalles: los moros aniquilan la retaguardia de Carlomagno; mueren Roldán y el obispo Turpín.', 'F&F', 'On his return from campaigning against the Moors in 778', {'d': FF_778, 'pdf': 10}],
    [844, None, 'historia', [], 'Pipino II de Aquitania, aliado con los vikingos, les deja remontar el Garona hasta Tolosa.', 'F&F', 'In 844 Pepin was accused of apostasy'],
    [1093, 1105, 'historia', [], 'Raimundo IV, conde de Tolosa y marqués de Provenza: apogeo de los condes y florecer de los trovadores.', 'F&F', 'reached their zenith with the rule of Raimond IV', {'d': FF_RAIMUNDO, 'pdf': 12}],
    [1145, None, 'historia', [], 'Bernardo de Claraval predica contra los herejes; tiene éxito en Albi y Tolosa, pero fuera de las ciudades lo reciben con burlas.', 'F&F', 'in 1145 Bernard of Clairvaux was sent to the region'],
    [1165, None, 'historia', [], 'Disputa de Lombers: los cátaros son declarados herejes, pero se van en paz; en 1167 se dan su propia jerarquía de obispos.', 'F&F', 'In 1165 a disputatio took place at Lombers', {'d': FF_LOMBERS, 'pdf': 15}],
    [1179, None, 'historia', [], 'El III Concilio de Letrán lanza el anatema contra los herejes y llama a tomar las armas contra ellos.', 'F&F', 'In 1179, the third Lateran Council'],
    [1207, None, 'historia', [], 'El conde Raimundo VI de Tolosa es excomulgado por proteger a los herejes.', 'F&F', 'In May 1207, Count Raimond VI of Toulouse was excommunicated'],
    [1208, None, 'historia', [], 'Un caballero mata al legado papal Pierre de Castelnau a orillas del Ródano, después de que el conde Raimundo lo amenazara.', 'F&F', 'Suddenly a knight appeared, lance leveled'],
    [1209, None, 'historia', [], 'Matanza de Béziers: los cruzados entran en la ciudad y matan a todos, también a los que se refugian en las iglesias.', 'F&F', 'His reply is said to have been the infamous words', {'sig': 1}],
    [1209, None, 'historia', [], 'Carcasona se rinde después de que los cruzados apresen a traición al vizconde Raimundo Roger Trencavel.', 'F&F', 'his foes treacherously took him prisoner'],
    [1209, None, 'historia', [], 'Simón de Montfort, nuevo jefe de la cruzada, se queda con treinta caballeros y se proclama vizconde de Béziers y Carcasona.', 'F&F', 'In the autumn of 1209, as the crusaders returned home'],
    [1211, None, 'historia', [], 'Fracasa la paz que intenta Pedro II de Aragón; siguen Lavaur, Les Casses y el primer sitio de Tolosa.', 'F&F', 'In 1211, King Pedro of Aragon attempted'],
    [1212, None, 'historia', [], 'La cruzada de los niños llega a Marsella; muchos embarcan hacia África y no se les vuelve a ver.', 'F&F', 'The year 1212 saw an extraordinary popular movement'],
    [1213, None, 'historia', [], 'Batalla de Muret: Montfort vence, muere el rey Pedro II de Aragón y se acaba la resistencia del sur durante años.', 'F&F', 'in autumn 1213'],
    [1215, None, 'historia', [], 'Simón de Montfort entra en Tolosa y se instala en el Château Narbonnais.', 'F&F', 'In 1215 Simon de Montfort triumphantly entered Toulouse'],
    [1215, None, 'historia', [], 'Los valdenses, predicadores que traducen la Biblia al occitano, son condenados como herejes.', 'F&F', 'but 1215 saw the Waldensians condemned as heretics'],
    [1217, None, 'historia', [], 'El conde Raimundo vuelve a Tolosa, que le abre las puertas; Montfort vuelve a sitiar la ciudad.', 'F&F', 'In the autumn of 1217, while de Montfort campaigned'],
    [1218, None, 'historia', ['Ex Miscellanea'], 'Simón de Montfort muere ante Tolosa de una pedrada; hay quien cree que la lanzó una máquina mágica de Tres Ex Miscellanea.', 'F&F', 'a stone from a siege machine upon the walls struck de Montfort'],
    [1219, None, 'historia', [], 'Segunda cruzada, de la corte francesa: matanza de Marmande; los invasores fracasan ante Tolosa y el conde Raimundo recupera su condado.', 'F&F', 'In 1219, a second crusade began'],
    [773, None, 'orden', ['Flambeau'], 'Se crean los Tribunales regionales; en el de Val-Negra todo gira en torno a la guerra de Flambeau contra los moros.', 'F&F', 'regional Tribunals were established in 773', {'d': FF_773, 'pdf': 9}],
    [774, None, 'orden', ['Flambeau'], 'Val-Negra es reconocida oficialmente, tras años discutiendo su carta con Guernicus, y se forma un Tribunal regional a su alrededor.', 'F&F', 'The next year, 774, the Covenant of Val-Negra'],
    [801, None, 'orden', ['Verditius'], 'Gelon, primer aprendiz de Verditius, es Primus de la Casa; vive décadas en Val-Negra y sus seguidores fundan la Cofradía de Roldán.', 'F&F', 'He became Primus of the House in 801', {'desde': 'Gelon of Verditius'}],
    [809, None, 'orden', ['Flambeau'], 'Kaeso, mago cristiano con un templo subterráneo de Mitra junto al Garona, entra en la Casa Flambeau; crea los Hoplitas.', 'F&F', 'joined House Flambeau in 809'],
    [820, None, 'orden', ['Flambeau'], 'Apromor, primer aprendiz de Flambeau, es el primer Primus de la Casa; acoge a magos paganos y, con Priamitus, recrea el Culto de Mercurio.', 'F&F', 'became the first Primus of the House in 820'],
    [821, 906, 'orden', ['Flambeau', 'Mercere'], 'Portus Cottiae, primera Casa Mercer y alianza del Culto de Mercurio en los Alpes Cotios; cae ante los bereberes en el 906.', 'F&F', 'Established in 821 by Julius Donnus of Flambeau', {'sig': 1}],
    [821, 911, 'orden', ['Diedne'], 'Yf, alianza Diedne en una isla de la costa de Arelat; cae ante Fraxinetum.', 'F&F', 'Yf (821', {'desde': True}],
    [822, 858, 'orden', ['Flambeau'], 'Lapurdum, alianza Flambeau en torno a un mitreo en la desembocadura del Adour; la abandonan por los vikingos.', 'F&F', 'Lapurdum (822', {'desde': True, 'hasta': 'Lariander (1192'}],
    [843, 1009, 'orden', [], 'Campus Elysii, maestros de espíritus en los Alyscamps de Arlés; los echa la expansión del Coenobium.', 'F&F', 'Campus Elysii (843'],
    [850, None, 'orden', ['Flambeau', 'Diedne'], 'Contra los magos rúnicos vikingos, la Casa Flambeau se resiente del papel pasivo de las alianzas Diedne de Gascuña.', 'F&F', 'much resentment developed in House Flambeau', {'ft': 'Mediados del s. IX', 'd': FF_VIKINGOS, 'pdf': 10}],
    [850, None, 'orden', ['Flambeau'], 'Kaeso funda Castra Solis en Burdeos contra una supuesta «Orden de Odín»; Burdeos cae ante los vikingos y Kaeso muere en una emboscada.', 'F&F', 'He established this new military base as a covenant called Castra Solis', {'ft': 'h. 850', 'sig': 1}],
    [855, None, 'orden', ['Flambeau'], 'Los Flambeau fundan Sinapis, en Anjou, como base más segura contra los vikingos; Castra Solis queda como campamento móvil.', 'F&F', 'In 855, the remaining Flambeau magi decided'],
    [865, None, 'orden', [], 'El Gran Tribunal define siete Tribunales: Val-Negra pasa al de Iberia y lo que hoy es Provenza queda en Francia Occidental y Lotaringia.', 'F&F', 'In 865 the Grand Tribunal defined seven regional Tribunals'],
    [889, 975, 'orden', ['Tytalus'], 'Fraxinetum: dos magi Tytalus renegados y una banda de moros andalusíes atacan Arelat desde el macizo de los Maures.', 'F&F', 'Two rogue Tytalan magi'],
    [895, 930, 'orden', ['Verditius'], 'Barbegal, alianza Verditius de tres magos herreros en los molinos de Arlés; la abandonan por los sarracenos.', 'F&F', 'Barbegal (895'],
    [898, None, 'orden', [], 'El Gran Tribunal acaba con el Tribunal de Lotaringia: lo que queda, en Arelat y el Tolosano, pasa a ser el Tribunal de Provenza.', 'F&F', 'This early entity ceased to exist after the Grand Tribunal decision of 898'],
    [901, 970, 'orden', ['Bjornaer'], 'Los Pájaros de la Camarga, alianza Bjornaer en el delta del Ródano; se une al Coenobium Rhodanien ante Fraxinetum.', 'F&F', 'The Birds of Camargue (901'],
    [945, 1011, 'orden', [], 'Askelarre, alianza de un aquelarre de sorginak herméticas, brujas vascas; la destruye la Guerra del Cisma.', 'F&F', 'Askelarre (945'],
    [955, None, 'orden', ['Ex Miscellanea'], 'Algunas sorginak, brujas vascas, entran en la Casa Ex Miscellanea.', 'F&F', 'A few sorginak eventually joined House Ex Miscellanea'],
    [955, 1008, 'orden', [], 'Donjon Leyre, vasalla de Montverte en las Landas, base contra los Pirineos vascos; sus fundadores mueren en la Guerra del Cisma.', 'F&F', 'Donjon Leyre (955'],
    [975, None, 'orden', [], 'El recién formado Coenobium Rhodanien, alianza de las alianzas de Arelat, destruye Fraxinetum en una Guerra de Magi.', 'F&F', 'Fraxinetum was destroyed in 975'],
    [975, None, 'orden', ['Criamon', 'Ex Miscellanea'], 'Anaïs, expulsada de la Casa Criamon, entra con sus seguidores en Ex Miscellanea: los cátaros gorgiásticos.', 'F&F', 'with her followers entered House Ex Miscellanea in 975'],
    [997, None, 'orden', ['Flambeau'], 'En el Gran Tribunal, los Hoplitas anuncian que han acabado con los vikingos en el Tribunal.', 'F&F', 'At the Grand Tribunal of 997, the Hoplites announced'],
    [*CISMA, 'orden', ['Flambeau', 'Diedne'], 'Guerra del Cisma: Val-Negra arrasa las alianzas Diedne de Gascuña y acaba cayendo; sus supervivientes se unen a Aedes Mercurii.', 'F&F', 'Diedne covenants fell to massed attacks from Val Negra', {'sig': 1}],
    [*CISMA, 'orden', ['Flambeau', 'Diedne'], 'Val-Negra en la Guerra del Cisma: de sus 25 magi sobreviven 4; cinco archimagos Diedne la asaltan y sueltan lo que guardaba la Puerta de Hierro.', 'F&F', 'Of 25 magi at the start of the conflict, only 4 survived', {'sig': 1}],
    [1012, None, 'orden', ['Flambeau'], 'Fin de Val-Negra, en los últimos días de la Guerra del Cisma: nadie sabe por qué no volvió a alzarse, ni dónde estaba.', 'F&F', 'Val-Negra (774', {'desde': True, 'hasta': 'Windgraven (1060'}],
    [1016, None, 'orden', [], 'Se funda Bellaquin, alianza de los Pirineos; en 1202 se traslada a Ordino, en Andorra.', 'F&F', 'Originally founded in 1016'],
    [1050, 1209, 'orden', [], 'Mistridge, alianza en una torre mágica al borde de un precipicio del Val du Bosque.', 'F&F', 'Mistridge (1050', {'desde': True, 'hasta': 'Portus Cottiae'}],
    [1060, 1197, 'orden', [], 'Windgraven, alianza de nigromantes famosa por su crueldad.', 'F&F', 'Windgraven (1060', {'desde': True, 'hasta': 'Yf (821'}],
    [1063, 1215, 'orden', ['Flambeau'], 'Filii Sinapis, alianza fundada por los Flambeau de la abandonada Sinapis de Normandía.', 'F&F', 'Filii Sinapis (1063'],
    [1089, 1210, 'orden', ['Jerbiton'], 'Berinor, pequeña alianza Jerbiton del condado de Tolosa, mecenas de trovadores; cae en 1210 por los hombres de Montfort.', 'F&F', 'Berinor (1089'],
    [1103, None, 'orden', ['Flambeau'], 'El Tribunal de Normandía se divide: Castra Solis encabeza a los que se pasan al Tribunal de Provenza, que se amplía.', 'F&F', 'When the Normandy Tribunal divided in 1103'],
    [1106, 1207, 'orden', [], 'Bentalone, alianza de verano; las tropas de Montfort la toman por un castillo cátaro y la arrasan.', 'F&F', 'Bentalone (1106'],
    [1129, None, 'orden', [], 'Gran Tribunal de 1129: la frontera entre Provenza y Normandía será la lengua, donde se hable occitano.', 'F&F', 'the 1129 Grand Tribunal ruled the border'],
    [1192, 1211, 'orden', ['Tremere'], 'Lariander, alianza Tremere de primavera en un bosque feérico de Montgey.', 'F&F', 'Lariander (1192', {'desde': True, 'hasta': 'Mistridge (1050'}],
    [1193, None, 'orden', ['Criamon'], 'Miniata Sophia, alianza de un eremita Criamon en las cuevas de Niaux, se presenta en el Tribunal.', 'F&F', 'They announced themselves at the Tribunal gathering in 1193'],
    [1197, None, 'orden', [], 'Los magi de Mistridge arrasan Windgraven, alianza de nigromantes, en una Guerra de Magi justa.', 'F&F', 'In 1197 the covenant of Windgraven'],
    [1207, None, 'orden', ['Tytalus'], 'Tribunal de 1207 en Aedes Mercurii: un día entero sobre la persecución de los cátaros, sin decidir nada; Oxioun de Tytalus pide no meterse en asuntos mundanos.', 'F&F', 'Held at Aedes Mercurii, this Tribunal spent a whole day'],
    [1208, None, 'orden', [], 'Muere Protantus, Quaesitor Jefe tradicionalista; lo sustituye Tibaut, transicionalista sin lazos con los mercurianos.', 'F&F', 'Shortly thereafter Protantus'],
    [1209, None, 'orden', ['Ex Miscellanea'], 'Tres, magus rústico, declara la Guerra de Magi a Mistridge y la arrasa con mercenarios y máquinas de asedio mágicas.', 'F&F', 'In the winter of 1209 a magus named Tres'],
    [1211, None, 'orden', ['Tremere'], 'Matanza de Montgey: en represalia, los cruzados destruyen el pueblo y la alianza Tremere de Lariander.', 'F&F', 'In the summer of 1211, peasants and a small party'],
    [1214, None, 'orden', ['Jerbiton', 'Ex Miscellanea'], 'Tribunal de 1214 en Castra Solis, el más agrio desde la Guerra del Cisma: echan a Tolomae de Jerbiton y Tres sale absuelto por pocos votos.', 'F&F', 'Remembered as one of the most discordant gatherings since the Schism War', {'sig': 2}],
    [1216, None, 'orden', ['Jerbiton'], 'La Casa Jerbiton expulsa a Tolomae, que pedía la guerra abierta contra la Iglesia; en 1218 lo declaran en Marcha y muere.', 'F&F', 'House Jerbiton expelled Tolomae and declared him orbus'],
    [1219, None, 'orden', [], 'Muere Tibaut, Quaesitor Presidente de Provenza; se da por hecho que su filia Beatrice lo sucederá.', 'F&F', 'Since the former Presiding Quaesitor Tibaut died last year'],
    [1217, None, 'historia', [], 'El papa Honorio III llama a la V cruzada.', 'TdI', 'En 1217, el papa Honorio III llamó a los cristianos', {'tr': 'Iberia'}],
]
# las fechas de la cronología de las Castas que no son de la Orden, Casas que nombran otros libros en esas fechas y su Tribunal
HISTORIA_CASTAS = {1185, 1204}
CASAS_EXTRA = {1204: ['Jerbiton'], CISMA[0]: ['Diedne', 'Tremere', 'Flambeau']}
TRIBUNAL_CASTAS = {937: 'Iberia'}


def paginas(ab):
    ruta = PDF[ab] if os.path.isabs(PDF[ab]) else os.path.join(RAIZ, 'libros', PDF[ab] + '.pdf')
    if not os.path.exists(ruta):
        sys.exit(f'Falta el PDF de {ab}: {ruta}' + (' (pásalo con --ff RUTA)' if ab == 'F&F' else ''))
    out = subprocess.run(['pdftotext', '-enc', 'UTF-8', ruta, '-'], capture_output=True)
    return out.stdout.decode('utf-8', 'replace').split('\f')


def parrafos(pags):
    """[(párrafo, [(posición, página del PDF)])] de todo el libro. pdftotext da un párrafo por línea, pero corta los que siguen
    en la página o la columna siguiente: una línea que no acaba en punto sigue en la próxima (sin los números de página ni los
    encabezados «CAPÍTULO» o «SECCIÓN»), salvo un título corto seguido de otra línea con mayúscula."""
    out, cur, segs, nl = [], '', [], 0
    for i, p in enumerate(pags):
        for linea in p.split('\n'):
            l = re.sub(r'\s+', ' ', linea).strip()
            if not l or re.fullmatch(r'\d{1,3}', l) or re.fullmatch(r'(CAP\S{1,3}TULO|SECCI\S{1,2}N)(\s+[IVXL]+)?', l) \
                    or re.fullmatch(r'Faith & Flame(\s+\d{1,3})?', l):
                continue
            if cur and not re.search(r'[.!?:»”")]$', cur) and not (nl == 1 and len(cur) < 70 and l[:1].isupper()):
                cur = cur[:-1] if cur.endswith('-') and l[:1].islower() else cur + ' '
                segs.append((len(cur), i + 1))
                cur += l
                nl += 1
            else:
                if cur: out.append((cur, segs))
                cur, segs, nl = l, [(0, i + 1)], 1
    if cur: out.append((cur, segs))
    return out


FIN = re.compile(r'(?<!\bSt)[.!?»”](?=\s+[«¿¡(“]?[A-ZÁÉÍÓÚÑ0-9])')  # «St. Gilles» no acaba la frase


def frase(parrafo, trozo):
    """La frase (o frases) del párrafo donde está el trozo: la que tiene la fecha, para el recuadro de la Crónica."""
    i = parrafo.index(trozo)
    fin = [m.end() for m in FIN.finditer(parrafo)]
    a = max([e for e in fin if e <= i] or [0])
    b = min([e for e in fin if e >= i + len(trozo)] or [len(parrafo)])
    return parrafo[a:b].strip()


def recorta(parrafo, f, n=1400):
    """Un párrafo muy largo, solo las frases de alrededor de la de la fecha."""
    if len(parrafo) <= n: return parrafo
    i = parrafo.index(f)
    fin = sorted({0, len(parrafo)} | {m.end() for m in FIN.finditer(parrafo)})
    a = max(e for e in fin if e <= i)
    b = min(e for e in fin if e >= i + len(f))
    while b - a < n:
        ant = [e for e in fin if e < a]
        sig = [e for e in fin if e > b]
        if not ant and not sig: break
        if ant and (not sig or a - ant[-1] <= sig[0] - b): a = ant[-1]
        else: b = sig[0]
    return ('… ' if a else '') + parrafo[a:b].strip() + (' …' if b < len(parrafo) else '')


def main():
    castas = json.load(open(os.path.join(RAIZ, 'data', 'cronologia.json'), encoding='utf-8'))
    pag_castas = int(str(castas.get('pags', '152')).split('-')[0])
    ev = []
    for e in castas['fechas']:
        x = {'a': e['a']}
        if e.get('b'): x['b'] = e['b']
        x['k'] = 'historia' if e['a'] in HISTORIA_CASTAS else 'orden'
        x['c'] = list(dict.fromkeys(e.get('c', []) + CASAS_EXTRA.get(e['a'], [])))
        if e['a'] in TRIBUNAL_CASTAS: x['tr'] = TRIBUNAL_CASTAS[e['a']]
        x['t'] = e['t']
        x['ref'] = ['HoH:TL', pag_castas, pag_castas + DESFASE['HoH:TL']]
        ev.append(x)
    cache, falta, dudas = {}, [], []
    for a, b, k, c, t, ab, trozo, *otros in EVENTOS:
        o = otros[0] if otros else {}
        if 'd' in o:
            parrafo, pdf = o['d'], o['pdf']
            f = o.get('f') or (frase(parrafo, trozo) if trozo else parrafo)
            if f not in parrafo: sys.exit(f'La frase no está en el párrafo: «{f}»')
        else:
            if ab not in cache: cache[ab] = parrafos(paginas(ab))
            P = cache[ab]
            hay = [j for j, (p, s) in enumerate(P) if trozo in p]
            if not hay:
                falta.append((ab, trozo)); continue
            if len(hay) > 1: dudas.append((ab, trozo, len(hay)))
            j = hay[-1]  # the last time: the first can be the table of contents
            parrafo, segs = P[j]
            pdf = max(pg for off, pg in segs if off <= parrafo.index(trozo))
            if o.get('desde') or o.get('hasta'):
                i0 = parrafo.index(trozo if o.get('desde') is True else o['desde']) if o.get('desde') else 0
                parrafo = parrafo[i0:parrafo.index(o['hasta'], i0) if o.get('hasta') else len(parrafo)].strip()
            f = frase(parrafo, trozo)
            parrafo = recorta(parrafo, f)
            for n in range(1, o.get('sig', 0) + 1):
                if j + n < len(P): parrafo += '\n\n' + P[j + n][0]
        x = {'a': a}
        if b: x['b'] = b
        x.update({'k': k, 'c': c})
        if o.get('ft'): x['ft'] = o['ft']
        if o.get('tr') or ab in TR_LIBRO: x['tr'] = o.get('tr') or TR_LIBRO[ab]
        x.update({'t': t, 'd': parrafo, 'f': f, 'ref': [ab, pdf - DESFASE[ab], pdf]})
        ev.append(x)
    if falta:
        sys.exit('No se encuentra en el libro: ' + '; '.join(f'{ab}: «{t}»' for ab, t in falta))
    for ab, t, n in dudas: print(f'aviso: «{t}» sale {n} veces en {ab}; se toma la última')
    ev.sort(key=lambda x: (x['a'], x.get('b') or x['a']))
    out = {'fuentes': FUENTES, 'libros': OTRA_LENGUA, 'nota': 'Las fechas de las Castas son el Apéndice de «Casas de Hermes: Castas»; las demás salen del texto de los libros, con un título que resume el párrafo. A qué Casas toca cada fecha no es del libro.', 'ev': ev}
    with open(os.path.join(RAIZ, 'data', 'historia.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print(len(ev), 'eventos:', sum(x['k'] == 'orden' for x in ev), 'de la Orden y', sum(x['k'] == 'historia' for x in ev), 'históricos;',
          sum(x.get('tr') == 'Iberia' for x in ev), 'de Iberia y', sum(x.get('tr') == 'Provenza' for x in ev), 'de Provenza')


if __name__ == '__main__':
    main()
