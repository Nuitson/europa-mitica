/* Los nombres de la gente de una alianza, según las lenguas y los pueblos del lugar hacia 1200 (generapj.js: grogs y compañeros al azar).
   - LENGUAS: por lengua, los nombres de hombre y de mujer que se usaban (los primeros, los más corrientes) y cómo dice de quién es hijo.
   - ZONAS: las comarcas de la Europa Mítica, con un punto del mapa, lo que pesa en ellas cada lengua (en tanto por ciento, a ojo: de 1200 no hay censos,
     solo lo que cuentan los historiadores de quién vivía dónde) y sus lugares.
   zonaDe busca la zona de una alianza por sus coordenadas o por lo que dice su lugar; sin nada de eso, se mezclan las de su Tribunal.
   Judíos y coptos tienen nombres propios, pero de lengua materna, la del lugar. Sin pantalla. */
import { norm } from '../base.js';
import { coordsDe } from '../astro.js';

/* clave: [lengua (como se escribe en la ficha), hombres, mujeres, hijo de: [delante él, delante ella, padres, detrás él, detrás ella]] («_» es un espacio; null: no lo usan) */
const IB = 'Sánchez Garcés Pérez Martínez López Domínguez Jiménez Fernández Rodríguez Álvarez Díaz González Muñoz Núñez Íñiguez Ordóñez Gutiérrez Ramírez Velázquez Ruiz';
const LENGUAS = {
  aragones: ['Aragonés', 'Sancho García Pedro Domingo Jimeno Fortún Martín Aznar Galindo Lope Íñigo Juan Blasco Miguel Ramiro Guillén Pascual Ato Bertrán Sanz Arnaldo Gil Berenguer Banzo Calvet Esteban', 'Sancha María Toda Urraca Oria Jimena Andregoto Teresa Elvira Mayor Blasquita Oneca Marta Estefanía Mencía Domenja Sol Endregota Pascuala Guillerma Bona', ['', '', 'Garcés Sánchez Aznárez Jiménez Fortúnez Galíndez Íñiguez López Pérez Domínguez Blázquez Martínez Sanz Gil', '', '']],
  navarro: ['Navarro', 'García Sancho Pedro Martín Jimeno Lope Íñigo Fortún Juan Miguel Semén Aznar Rodrigo Domingo Pascual Diego Teobaldo Ochoa', 'María Toda Sancha Urraca Teresa Oria Jimena Oneca Elvira Mayor Mencía Milia Andregoto Narbona', ['', '', 'Garcés Sánchez Jiménez Íñiguez López Pérez Martínez Aznárez Fortúnez', '', '']],
  castellano: ['Castellano', 'Pedro Domingo Martín Juan Gonzalo Rodrigo Fernando García Diego Lope Álvaro Miguel Gutierre Nuño Sancho Munio Tello Pascual Alfonso Esteban Velasco Gómez Ordoño Yagüe Blasco Mateo', 'María Urraca Mayor Sancha Teresa Elvira Marina Jimena Mencía Sol Toda Inés Juana Leonor Aldonza Estefanía Dominga Menga Berenguela Illana', ['', '', IB, '', '']],
  asturleones: ['Asturleonés', 'Pedro Pelayo Martín Fernando Juan Domingo Rodrigo Suero Munio Alfonso Gonzalo Ordoño Diego Bermudo Froila Miguel Isidro Tomé Cipriano Vela Facundo Gutierre', 'María Marina Urraca Teresa Elvira Mayor Sancha Jimena Aldonza Godina Eulalia Mioro Fronilde Justa Velasquita Dominga Gontrodo', ['', '', 'Peláez Suárez Fernández Rodríguez Pérez Martínez Domínguez Ordóñez Bermúdez Froílaz Velázquez Muñiz González', '', '']],
  gallego: ['Galaicoportugués', 'Pedro Martim Johan Paio Fernando Mendo Gonçalo Soeiro Nuno Afonso Vasco Lourenço Domingos Rui Gil Estêvão Egas Airas Pero Vicente Ermígio Gomes', 'Maria Marinha Urraca Teresa Mor Elvira Sancha Ouroana Dórdia Constança Châmoa Aldonça Froilhe Domingas Gontinha Orraca Justa', ['', '', 'Peres Martins Eanes Pais Fernandes Mendes Gonçalves Soares Nunes Afonso Vasques Domingues Viegas', '', '']],
  vasco: ['Vasco', 'Eneko Lope Santso Otxoa Garzea Beila Semeno Petri Martie Johane Orti Azenari Zuria Fortun Mikele Belasko Otsando Beltza Zentol Umea', 'Toda Maria Urraka Oneka Eneka Amuna Usoa Andere Santsa Lopeiza Semera Domeka Andregoto Osana Oria Nabarra Ezkerra', ['', '', 'Ochoa Garzeiz Lopeiz Enekoitz Santsoitz Belaskoitz Otsoiz', '', '']],
  catalan: ['Catalán', 'Guillem Pere Ramon Bernat Berenguer Arnau Joan Ponç Jaume Bertran Ermengol Galceran Hug Dalmau Romeu Martí Miquel Ferrer Domènec Oriol Mir Borrell Gombau Guerau', 'Maria Guillema Ermessenda Sança Berenguera Elisenda Agnès Dolça Saurina Arsenda Bernarda Garsenda Blanca Estefania Sibil·la Alamanda Romia Ponça Adelaida', ['', '', 'Guillem Ramon Pere Bernat Arnau Berenguer Ponç Mir', '', '']],
  occitano: ['Occitano', 'Guilhem Peire Raimon Bernat Arnaut Joan Ponç Uc Bertran Aimeric Guiraut Gaucelm Rogier Esteve Domenge Jordan Sicart Amiel Isarn Matfre Bertomieu Gausbert Azemar Olivier', 'Maria Guilhelma Raimonda Bernarda Peirona Azalais Ermengarda Aimengart Blanca Beatritz Esclarmonda Alamanda Garsenda Brunissenda Fabrissa Rixenda Saura Sibilla Flors Navarra Tiburga', ['', '', 'Guilhem Peire Raimon Bernat Arnaut Ponç Aimeric', '', '']],
  gascon: ['Gascón', 'Guilhem Arnaut Bernat Pèir Gaston Sants Loup Vidau Ramon Fortaner Centolh Bidau Auger Menaud Garsia Johan Espanh Donat Aner Odon', 'Maria Garsia Guiscarda Contors Navarra Talesa Condor Bernarda Sancia Brunissenda Gualharda Assalida Mirabela Domenja Bona Faís', ['', '', 'Guilhem Arnaut Sants Garsia Aner Loup', '', '']],
  arabe: ['Árabe', 'Muhammad Ahmad Alí Abd_Allah Ibrahim Yusuf Musa Hasan Umar Sulayman Isa Said Abd_al-Rahman Yahya Husayn Jalaf Abd_al-Malik Uthman Faray Ismail Ayyub Zayd Lubb Qasim Mufarriy', 'Fatima Aisha Maryam Zaynab Jadiya Amina Sitt Rahma Shams Nuzha Zahra Asma Halima Jamila Umm_al-Fath Hafsa Safiya Ruqayya Lubna Mahbuba', ['ibn ', 'bint ', 'Muhammad Ahmad Alí Yusuf Ibrahim Sulayman Hasan Musa Jalaf Umar Said Isa Yahya', '', '']],
  bereber: ['Bereber', 'Muhammad Yusuf Ziri Abd_Allah Tashfin Ibrahim Yaqub Dawud Ishaq Musa Sir Wanudin Yidder Izem Ali Mazdali Hammu Buluggin Yahya Tamim', 'Fatima Tamima Zaynab Aisha Tazuggart Kanza Tamagit Hawwa Maryam Yamina Tiziri Jadiya Tlaytmas Rahma', ['ibn ', 'bint ', 'Yusuf Ziri Tashfin Yaqub Ibrahim Ishaq Muhammad Musa', '', '']],
  judio: ['', 'Abraham Isaac Yosef Yaacob Moshé Shelomo Yehudá Samuel Todros David Mosé Vidal Meir Açach Salamón Bonafós Haim Eleazar Natán Menahem', 'Sara Raquel Ester Rebeca Dueña Bonadona Astruga Miriam Lea Jamila Oro Sol Reina Hanna Belida Orabuena', ['ben ', 'bat ', 'Abraham Isaac Yosef Moshé Shelomo Yehudá Samuel David Yaacob Meir', '', '']],
  copto: ['', 'Mina Girgis Butrus Marqus Shenuda Bishoy Mijail Yuhanna Gabriel Tadros Buqtur Ishaq', 'Maryam Damiana Irini Marta Barbara Sofia Demiana Salome Helena Tecla', null],
  frances: ['Francés', 'Guillaume Jean Pierre Robert Hugues Renaud Thibaut Geoffroi Raoul Gautier Étienne Eudes Gui Thomas Simon Nicolas Henri Philippe Garnier Milon Foulques Baudouin Huet Colin Gilles Martin', 'Marie Jeanne Agnès Alix Isabelle Mathilde Marguerite Héloïse Aveline Emeline Perronelle Hersent Richeut Odeline Ermengarde Blanche Mahaut Béatrice Eudeline Cécile Mabile', null],
  normando: ['Normando', 'Guillaume Robert Richard Raoul Roger Hugues Gautier Henri Gilbert Osbern Geoffroi Renouf Toustain Alain Simon Turold Rainfroi Anquetil Gui Nicolas Onfroi Philippe', 'Mathilde Agnès Alice Emma Marie Isabelle Avice Cécile Muriel Hawise Rohese Adèle Mabel Gunnor Sibylle Edeline Basilie Yvette', ['Fitz ', null, 'Robert Hugh Osbern Gilbert Alan Ralph Walter Roger Thurstan', '', '']],
  breton: ['Bretón', 'Alan Conan Yann Hervé Riwal Even Judicael Morvan Salaün Tangi Hoël Derrien Budic Rivoal Gwion Kadou Guihomar Meven Gradlon Per', 'Mari Hawiz Enoguen Berta Konstanza Anna Azenor Orwen Levenez Katell Rivanon Tifenn Junargant Nolwenn', ['ab ', 'merch ', 'Alan Conan Hervé Even Judicael Morvan Riwal', '', '']],
  flamenco: ['Flamenco', 'Jan Willem Boudewijn Pieter Diederik Lambert Wouter Hendrik Gillis Arnout Gerard Robrecht Zeger Simon Rijkaard Klaas Lodewijk Joost Everard Daneel', 'Margriet Lijsbet Aleidis Machteld Marie Kateline Beatrijs Heilwich Avezoete Clementia Geertrui Hadewijch Ymma Oda Ermgard', null],
  francoprovenzal: ['Francoprovenzal', 'Pierre Guillermo Umberto Amadeo Jacques Johan Aymon Hugo Rodolfo Ponce Martin Boson Girard Turumbert Bernard Anthelme Vuillelme Perronet Uldric', 'Marie Guigone Alaysia Agnès Beatrice Pernette Johanna Ancelise Margarite Jacquette Willelma Clémence Aymonette Nantelme', null],
  retorromance: ['Retorromance', 'Gion Peder Andri Flurin Gieri Martin Giachen Clau Duri Risch Luregn Gaudenz Conrad Vigeli Placi', 'Onna Maria Barla Ursina Mengia Nesa Chatrina Aita Flurina Gada Lucia', null],
  aleman: ['Alto alemán', 'Heinrich Konrad Hermann Ulrich Friedrich Rudolf Albrecht Johann Dietrich Otto Walter Eberhard Berthold Wernher Gerhard Ludwig Ekkehard Wolfram Hartmann Gottfried Burkhard Reinmar Sigfrid', 'Mechthild Adelheid Gertrud Hedwig Agnes Elisabeth Kunigunde Irmgard Jutta Richenza Hildegund Berta Judith Margarete Gisela Sophie Luitgard Uta Heilwig', null],
  bajoaleman: ['Bajo alemán', 'Hinrik Johan Diderik Bernd Herman Albrecht Gerd Ludolf Wulbrand Otto Volkmar Werner Reineke Arnd Bertold Detlef Marquard Lüder Eggert Hartwig', 'Gertrud Alheid Mechtild Jutta Wobbeke Ida Greteke Hille Elisabeth Oda Kunigund Windelborg Beke Tibbeke Hadewig', null],
  frisio: ['Frisio', 'Folkert Sibrand Wiard Keno Hayo Eppo Tjaard Okko Menno Haring Edzard Doedo Ubbo Gerbrand Reinert Liudger', 'Hidda Tetta Foelke Okka Swana Frouwa Ava Bauwe Reinou Teda Wiebke Ymke Jildou', null],
  ingles: ['Inglés', 'William Robert Richard John Roger Hugh Walter Ralph Thomas Adam Edwin Godwin Alwin Edric Wulfric Gilbert Simon Alfred Osbert Aylmer Ketel Leofric Hob Swein Peter Hereward', 'Alice Matilda Agnes Edith Emma Godgifu Gunnilda Margery Isabel Aldith Ailith Cecily Goda Leofrun Juliana Avice Wulfhild Christina Eadgyth Hawise', null],
  gales: ['Galés', 'Llywelyn Gruffudd Dafydd Rhys Hywel Ieuan Madog Owain Maredudd Cadwgan Iorwerth Gwilym Einion Cynan Goronwy Morgan Ednyfed Tudur Meurig Bleddyn Gwion', 'Gwenllian Angharad Nest Gwladus Tangwystl Lleucu Hunydd Generys Myfanwy Morfudd Efa Dyddgu Gwerful Mabli Marared Perweur', ['ap ', 'ferch ', 'Llywelyn Gruffudd Dafydd Rhys Hywel Madog Cadwgan Maredudd Morgan', '', '']],
  cornico: ['Córnico', 'Jowan Cador Petroc Jago Myghal Wella Meriasek Ricard Rawlyn Gawen Costentyn Davy Udren Kenwyn Morcant Hicca', 'Jenna Meraud Ysella Morwenna Tamsyn Jenifer Maria Senara Eva Lowena Wenna Elowen', null],
  irlandes: ['Irlandés', 'Domhnall Conchobhar Cormac Murchadh Donnchadh Aodh Diarmaid Toirdhealbhach Tadhg Brian Niall Ruaidhrí Muircheartach Cathal Maol_Íosa Giolla_Pádraig Fearghal Cian Lochlainn Eoghan Finghin', 'Gormlaith Sadhbh Dearbhfhorgaill Mór Beanmhídhe Aoife Fionnghuala Sláine Dubh_Easa Éadaoin Ragnailt Taillte Caiteríona Órlaith Róis Lasairfhíona', ['mac ', 'iníon ', 'Domhnaill Conchobhair Cormaic Murchadha Donnchadha Aodha Diarmada Taidhg Briain Néill', '', '']],
  gaelico: ['Gaélico escocés', 'Domhnall Donnchadh Máel_Coluim Aonghas Fearghas Eoghan Gille_Brìghde Lochlann Niall Somhairle Ruairidh Cailean Dubhghall Fearchar Gille_Míchéil Cinaed Uhtred Morgann', 'Marsaili Muireall Beathag Oighrig Fionnghal Mòr Forbhlaith Mairead Gruoch Caitrìona Raghnaid Dearbhorgail Eithne Ailios', ['mac ', 'nighean ', 'Dhomhnaill Dhonnchaidh Aonghais Fhearghais Eoghain Néill Lochlainn Ruairidh Chailein', '', '']],
  nordico: ['Nórdico', 'Olafr Haraldr Sigurdr Thorfinnr Einarr Magnús Thorsteinn Ketill Erlendr Hákon Sveinn Ívarr Thorkell Rögnvaldr Arni Gunnarr Helgi Kolbeinn Hávardr', 'Ingibjörg Gudrun Ragnhildr Thora Helga Sigrídr Gunnhildr Frakkok Audr Margrét Ingrídr Astrídr Asleif Herborg', ['', '', 'Ólafs Haralds Sigurdar Einars Thorsteins Ketils Sveins Ívars Magnús', 'son', 'dóttir']],
  noruego: ['Noruego', 'Olav Harald Sigurd Haakon Magnus Erling Eirik Torstein Øystein Guttorm Arne Bård Ivar Gunnar Audun Tore Sverre Inge', 'Ingeborg Ragnhild Gudrun Sigrid Kristin Margrete Astrid Gyda Tora Cecilia Helga Ragnfrid Gunnhild', ['', '', 'Olavs Haralds Sigurds Eiriks Arnes Ivars Erlings', 'son', 'datter']],
  islandes: ['Islandés', 'Jón Snorri Sturla Thorvaldur Gissur Páll Ólafur Thórdur Sighvatur Kolbeinn Einar Hrafn Gudmundur Ormur Thorsteinn Árni Brandur', 'Gudrún Thórdís Solveig Hallveig Ingibjörg Helga Valgerdur Vigdís Jóreidur Sigrídur Thurídur Halldóra Steinvör', ['', '', 'Jóns Snorra Sturlu Thórdar Páls Einars Gudmundar Ólafs', 'son', 'dóttir']],
  danes: ['Danés', 'Niels Peder Jens Knud Valdemar Esbern Svend Oluf Aage Toke Absalon Ebbe Bo Tue Skjalm Erik Asser Thorkil', 'Ingeborg Kirsten Margrete Bodil Gunhild Helene Cecilie Inge Thyra Tove Gyde Regitze Gro', ['', '', 'Niel Peder Jen Svend Oluf Esbern Tue', 'sen', 'sdatter']],
  sueco: ['Sueco', 'Olof Karl Sverker Erik Knut Birger Johan Magnus Folke Nils Sigge Ulf Holmger Bengt Ingevald Gustaf Håkan', 'Ingrid Kristina Ingegerd Helena Margareta Sigrid Ragnhild Cecilia Estrid Ulvhild Katarina Rikissa Botild', ['', '', 'Olofs Karls Eriks Knuts Nils Birgers Magnus', 'son', 'dotter']],
  lombardo: ['Italiano del norte', 'Guglielmo Pietro Giovanni Alberto Guido Ottone Lanfranco Uberto Ardizzone Oberto Ansaldo Anselmo Rogerio Giacomo Arnaldo Enrico Bonifacio Manfredo Ruggero Gandolfo Ogerio Tommaso', 'Maria Adelasia Giovanna Imelda Alda Berta Beatrice Sibilla Giulia Richelda Contessa Agnese Bellina Drua Guglielma Matelda', null],
  veneciano: ['Veneciano', 'Marco Piero Zuane Domenico Pangrazio Vitale Giacomo Leonardo Orio Bartolomeo Tomaso Nicolò Stefano Marino Rainerio Badoer Lorenzo Zorzi Aurio', 'Maria Zanetta Daria Agnese Costanza Marchesina Felicita Tommasina Caterina Primera Beriola Richelda Auria', null],
  toscano: ['Toscano', 'Guido Ugo Giovanni Ranieri Bonaccorso Iacopo Ildebrando Alberto Gherardo Bernardo Pietro Ugolino Lotario Bencivenni Arrigo Buondelmonte Martino Forese Ruggeri Cacciaguida', 'Berta Maria Gemma Matelda Bice Giovanna Beldimandi Contessa Ermellina Imilia Gualdrada Diana Tessa Bellacara Piccarda Nuta', ['di ', 'di ', 'Guido Ugo Giovanni Ranieri Martino Bernardo Bonaccorso', '', '']],
  italiano: ['Italiano', 'Pietro Giovanni Leone Gregorio Cencio Oddone Romano Nicola Stefano Angelo Benedetto Paolo Lando Giordano Rinaldo Francesco Bernardo Sasso Tebaldo', 'Maria Costanza Giacoma Teodora Stefania Perna Scotta Agnese Romana Bona Rosa Purpura Altruda', ['di ', 'di ', 'Pietro Giovanni Leone Cencio Romano Oddone Stefano', '', '']],
  napolitano: ['Napolitano', 'Giovanni Pietro Nicola Guglielmo Ruggero Landolfo Pandolfo Sergio Roberto Matteo Leone Riccardo Bartolomeo Tommaso Ursone Maraldo Gaudio Alferio', 'Maria Gaita Altruda Sikelgaita Marotta Teodora Truda Sica Mabilia Costanza Gemma Grusa Anna Aloara', ['di ', 'di ', 'Giovanni Pietro Landolfo Nicola Sergio Leone Matteo', '', '']],
  siciliano: ['Siciliano', 'Guglielmo Ruggero Giovanni Nicola Roberto Pietro Matteo Riccardo Filippo Gualtiero Bartolomeo Enrico Leone Simone Goffredo Ansaldo', 'Maria Costanza Margherita Agata Lucia Rosalia Adelasia Sibilla Alisia Macalda Perna Eleonora', null],
  sardo: ['Sardo', 'Comita Gosantine Mariane Barisone Torchitorio Pedru Gonnario Ithoccor Trogodori Gunnari Furatu Orzocco Jorgi Saltaro', 'Elene Maria Vera Susanna Padulesa Preziosa Adelasia Nibata Justa Muscunione Jorgia Anna', null],
  corso: ['Corso', 'Ghjuvanni Petru Orsu Guglielmu Anto Arrigu Ugu Carlu Martinu Simone Sinuccellu Orlandu Pasquale', 'Maria Orsula Anna Lucia Ghjulia Savilia Chjara Restituta Devota Bianca', null],
  romaico: ['Romaico', 'Ioannes Konstantinos Georgios Nikolaos Theodoros Michael Demetrios Basileios Leon Manuel Alexios Andronikos Stephanos Nikephoros Petros Eustathios Isaakios Kosmas Photios Romanos', 'Maria Anna Eudokia Theodora Irene Zoe Helena Euphrosyne Kale Xene Eirene Anastasia Theophano Thomais Sophia Kyriake', null],
  armenio: ['Armenio', 'Hovhannes Grigor Levon Hetum Sargis Vahram Ruben Thoros Mleh Kirakos Ashot Smbat Gagik Nerses Hakob Vasil Mkhitar Konstandin', 'Mariam Rita Zabel Anna Dolet Keran Shushan Sofia Khatun Sirarpi Mariun Hripsime', null],
  siriaco: ['Siriaco', 'Yohannan Gabriel Ephrem Barsauma Yaqub Mikhael Behnam Bar_Hadad Saba Sargis Shemun Giwargis Abdisho Ishaq Tuma', 'Maryam Shmuni Marta Febronia Sara Helena Shirin Hannah Barbara Tecla', ['bar ', 'bat ', 'Yohannan Gabriel Yaqub Mikhael Sargis Shemun Tuma', '', '']],
  turco: ['Turco', 'Kiliç Arslan Ali Süleyman Mehmed Aytekin Turgut Ertugrul Mesud Yusuf Ilyas Sungur Alp Togrul Kaya Artuk', 'Fatma Aysel Melike Turkan Hatice Ilbilge Ayse Aybike Gülsen Terken', ['ibn ', 'bint ', 'Süleyman Mesud Ali Yusuf Artuk Mehmed', '', '']],
  hungaro: ['Húngaro', 'István András Péter János Pál László Imre Béla Miklós Gergely Márton Lőrinc Domokos Csaba Mihály Bálint Farkas Benedek Gyula Tamás', 'Erzsébet Margit Ilona Anna Mária Katalin Ágota Zsófia Judit Klára Gyöngy Szépa Piroska Csala', null],
  valaco: ['Valaco', 'Ion Radu Petru Vlad Bogdan Stan Neagu Mircea Stoica Barbu Dragomir Oprea Ursu Manea Tatomir', 'Maria Ana Stana Neaga Ilinca Marina Voica Stoiana Dobra Anca Rada', null],
  albanes: ['Albanés', 'Gjon Progon Dhimitër Gjin Pal Lekë Andrea Tanush Nikollë Pjetër Bardh Gjergj Vlash Muzakë', 'Maria Komita Mara Vojsava Helena Katerina Angjelina Dafina Bardha Mirë', null],
  bulgaro: ['Búlgaro', 'Ivan Petar Asen Kaloyan Stoyan Dragan Boril Georgi Dobromir Nikola Slav Teodor Boyan Radoslav Momchil Mihail', 'Maria Elena Anna Desislava Kera Rada Stoyana Tamara Dobra Boyana Yana Kalina', null],
  serbio: ['Serbio', 'Stefan Nemanja Radoslav Vukan Miroslav Rastko Bogdan Dragan Vuk Branko Tihomir Desislav Prvoslav Nikola Milos Djordje', 'Ana Jelena Stana Dragana Milica Mara Radoslava Desa Vukosava Jevdokija Ljubica', null],
  croata: ['Croata', 'Ivan Petar Juraj Stjepan Tomislav Dobrica Vuk Nikola Zvonimir Desislav Pribislav Martin Radovan Grgur Drazen Vidoslav', 'Marija Jelena Ana Dobrila Slava Desa Katarina Stana Draga Mirna Ljuba Nevena', null],
  dalmata: ['Dálmata', 'Zuane Piero Nicola Stefano Grisogono Damiano Trifon Marin Vito Lorenzo Luca Micha Andrea', 'Maria Dobra Nicoleta Anna Desa Marica Pervula Draga Stana Slava', null],
  esloveno: ['Esloveno', 'Janez Jurij Martin Andrej Matija Gregor Tomaz Jakob Luka Ozbolt Stefan Primoz Hema', 'Marija Ana Neza Hema Jera Katarina Marjeta Ursa Barbara Lucija', null],
  checo: ['Checo', 'Jan Petr Vaclav Vladislav Bretislav Sobeslav Jaroslav Martin Pribislav Zbynek Bohus Ctibor Mikulas Hroznata Vojtech Jakub Divis Zdenek', 'Ludmila Anna Marie Bozena Katerina Zdislava Dobrava Vlasta Jitka Kunhuta Svatava Eliska Milada', null],
  eslavo: ['Eslavo occidental', 'Pribislav Jaromar Niklot Bogislav Kazimir Jaropelk Borislav Wartislav Mestwin Sambor Swantopolk Dobeslav Ratibor Jan Martin', 'Dobroslava Miroslava Woislava Anastazja Zwinislava Slavina Anna Marusza Jaromira Dobra', null],
  polaco: ['Polaco', 'Jan Piotr Mikołaj Stanisław Wojciech Bolesław Mieszko Kazimierz Jakub Sędziwój Dobiesław Marcin Paweł Zbigniew Przybysław Mściwoj Gniewomir Klemens', 'Maria Anna Katarzyna Dobrosława Wierzchosława Bogumiła Świętosława Zwinisława Elżbieta Gertruda Jadwiga Stanisława Wisława', null],
  ruso: ['Ruso', 'Iván Vasili Fiódor Mijaíl Dmitri Gueorgui Semión Yuri Stepán Yákov Dobrynia Tverdislav Mstislav Miroshka Sadko Ratmir Boris Oleg Nezhata Yarosláv', 'María Ana Olga Yevdokía Feodosia Irina Yelena Marfa Predslava Zvenislava Uliana Vasilisa Agafia Verjuslava', ['', '', 'Ivánov Petrov Vasíliev Mijáilov Fiódorov Stepánov Borísov Ratmírov', 'ich', 'na']],
  lituano: ['Lituano', 'Mindaugas Daugirdas Zivinbudas Vykintas Dausprungas Tautvilas Erdvilas Gedvydas Ringaudas Vismantas Jaunutis Daujotas Kestutis', 'Morta Ruta Aldona Birute Gedvyde Danute Milda Eglé Daiva Vaiva', null],
  leton: ['Letón', 'Talibald Visvaldis Rameko Varidote Imants Lamekin Drivinalde Viestards Rusins Waribule Nameisis Teodoriks Tautvaldis', 'Laima Mara Velta Ausma Dzintra Zelma Austra Skaidrite Rasma', null],
  prusiano: ['Prusiano', 'Herkus Glande Glappe Auktume Diwane Skomantas Pipin Sirgune Kodrune Kantegerd Warpoda Suavabuno Matto', 'Nomeda Poyata Gedete Sirgite Ramba Skalwa Austra Romove', null],
  livonio: ['Livonio', 'Kaupo Ako Dabrel Rusin Ninnus Vesike Alo Viezo Anno Imaut Asso Uldenago', 'Maie Lemme Ilo Kaia Liiv Aita Meeli Virve', null],
  estonio: ['Estonio', 'Lembitu Kaur Unnepewe Wottele Maniwalde Viljo Meelis Tabelin Ülo Kalev Ylle Himot', 'Lemme Leida Aita Maimu Helme Virve Imbi Meeli Laine', null],
  finlandes: ['Finlandés', 'Lalli Ikitieto Mielitty Kauko Ihalempi Toivottu Hyväneuvo Mielikko Unto Lempo Kaukomieli Tapio', 'Kerttu Aino Mielikki Lempi Annikki Tuulikki Vellamo Päivä Ihana', null],
  carelio: ['Carelio', 'Valit Ihalo Toivut Mikki Igala Nousia Rokkaci Melit Lembitti Vihtimo Kaukoi', 'Annikki Okoi Palaga Lempi Kaisa Tarja Mielikki Vasilja', null],
  cumano: ['Cumano', 'Konchak Kutan Bachman Köten Tigak Begluk Sutoy Bortz Alpar Kuthen Arbuz Boniak Tugor', 'Aydolay Erzebet Mandola Seven Kunbike Turun Sarila Altin', null]
};

/* [zona, latitud, longitud, Tribunal, 'lengua peso …', 'sus lugares', 'otras palabras por las que se reconoce'] */
const ZONAS = [
  ['Alto Aragón', 42.6, -0.2, 'iberia', 'aragones 72 gascon 8 occitano 8 vasco 4 arabe 3 judio 3 catalan 2', 'Jaca,Boltaña,Aínsa,Broto,Torla,Bielsa,Biescas,Fanlo,Loarre,Ansó', 'sorores,ordesa,arazas,monte perdido,sobrarbe,pirineo aragones'],
  ['Huesca y el Somontano', 42.1, -0.25, 'iberia', 'aragones 62 arabe 22 catalan 6 judio 5 occitano 5', 'Huesca,Barbastro,Alquézar,Ayerbe,Bolea,Montearagón,Almudévar', 'somontano,guara'],
  ['Ribagorza', 42.4, 0.5, 'iberia', 'catalan 48 aragones 40 occitano 5 arabe 4 judio 3', 'Roda,Benabarre,Graus,Benasque,Castejón,Montañana', 'isabena,noguera'],
  ['Zaragoza y el valle del Ebro', 41.6, -0.9, 'iberia', 'aragones 50 arabe 33 judio 6 navarro 4 occitano 4 castellano 3', 'Zaragoza,Tarazona,Borja,Calatayud,Ejea,Belchite,Épila', 'moncayo,monegros,ebro'],
  ['Teruel y Daroca', 40.7, -1.2, 'iberia', 'aragones 62 arabe 22 castellano 8 navarro 4 judio 4', 'Teruel,Daroca,Montalbán,Alcañiz,Cella', 'albarracin,maestrazgo'],
  ['Pamplona y los valles navarros', 42.85, -1.6, 'iberia', 'vasco 72 navarro 14 occitano 10 judio 4', 'Pamplona,Roncesvalles,Sangüesa,Leire,Aoiz,Ochagavía', 'navarra,roncal,baztan'],
  ['La Ribera de Navarra', 42.1, -1.6, 'iberia', 'navarro 55 arabe 18 vasco 12 judio 7 aragones 5 castellano 3', 'Tudela,Olite,Tafalla,Corella,Cascante', 'bardenas'],
  ['Álava, Vizcaya y Guipúzcoa', 43.1, -2.6, 'iberia', 'vasco 90 castellano 6 gascon 4', 'Vitoria,Durango,San Sebastián,Oñate,Orduña,Bermeo', 'vasco,vascongadas,alava,vizcaya,guipuzcoa'],
  ['La Rioja y Burgos', 42.4, -3.2, 'iberia', 'castellano 72 vasco 15 frances 4 judio 4 arabe 3 navarro 2', 'Burgos,Nájera,Logroño,Santo Domingo,Belorado,Silos', 'rioja'],
  ['Castilla la Vieja', 41.3, -4.3, 'iberia', 'castellano 84 arabe 4 judio 4 vasco 3 asturleones 3 gallego 2', 'Valladolid,Segovia,Ávila,Soria,Sepúlveda,Palencia,Arévalo', 'castilla'],
  ['Asturias y León', 42.9, -5.8, 'iberia', 'asturleones 82 castellano 6 gallego 6 frances 3 judio 3', 'León,Oviedo,Astorga,Sahagún,Ponferrada,Cangas', 'asturias,bierzo'],
  ['Zamora y Salamanca', 41.1, -5.9, 'iberia', 'asturleones 60 castellano 22 gallego 8 judio 4 arabe 3 frances 3', 'Salamanca,Zamora,Toro,Ciudad Rodrigo,Ledesma', ''],
  ['Galicia', 42.8, -8.2, 'iberia', 'gallego 94 asturleones 3 frances 2 judio 1', 'Santiago,Lugo,Orense,Tuy,Betanzos,Padrón', 'compostela'],
  ['El norte de Portugal', 41, -8.3, 'iberia', 'gallego 88 arabe 7 judio 3 frances 2', 'Oporto,Braga,Guimarães,Coímbra,Viseu,Lamego', 'portugal'],
  ['Lisboa y el Tajo', 38.9, -9, 'iberia', 'gallego 55 arabe 35 judio 5 frances 3 ingles 2', 'Lisboa,Santarém,Sintra,Tomar,Évora', ''],
  ['Toledo y La Mancha', 39.6, -3.8, 'iberia', 'castellano 55 arabe 33 judio 8 frances 2 vasco 2', 'Toledo,Talavera,Madrid,Calatrava,Ocaña,Maqueda', 'mancha,duresca'],
  ['Cuenca y La Alcarria', 40.1, -2.3, 'iberia', 'castellano 72 arabe 16 judio 5 aragones 5 navarro 2', 'Cuenca,Molina,Guadalajara,Sigüenza,Huete', 'alcarria'],
  ['Extremadura', 39.3, -6.2, 'iberia', 'arabe 38 asturleones 35 castellano 20 bereber 4 judio 3', 'Cáceres,Plasencia,Coria,Trujillo,Badajoz,Mérida', ''],
  ['La Cataluña Vieja', 41.8, 2.3, 'iberia', 'catalan 90 occitano 4 judio 4 arabe 2', 'Barcelona,Gerona,Vic,Besalú,Ripoll,Manresa,Montserrat', 'cataluña,ampurdan'],
  ['El Pirineo catalán', 42.4, 1.4, 'iberia', 'catalan 89 occitano 5 gascon 4 judio 2', 'Urgel,Puigcerdá,Sort,Berga,Andorra,Tremp', 'pallars,cerdaña,aran'],
  ['La Cataluña Nueva', 41.1, 0.7, 'iberia', 'catalan 62 arabe 26 judio 6 aragones 3 occitano 3', 'Lérida,Tortosa,Tarragona,Fraga,Balaguer,Poblet', ''],
  ['Valencia', 39.4, -0.6, 'iberia', 'arabe 90 bereber 5 judio 5', 'Valencia,Játiva,Denia,Sagunto,Alcira,Burriana', 'levante peninsular,columbretes'],
  ['Murcia', 38, -1.3, 'iberia', 'arabe 90 bereber 5 judio 5', 'Murcia,Orihuela,Lorca,Cartagena,Alicante', ''],
  ['Granada y Almería', 37.1, -3.3, 'iberia', 'arabe 82 bereber 12 judio 6', 'Granada,Almería,Guadix,Málaga,Baza', 'alpujarras,sierra nevada'],
  ['Sevilla y Córdoba', 37.6, -5.4, 'iberia', 'arabe 82 bereber 12 judio 6', 'Sevilla,Córdoba,Écija,Carmona,Jaén,Jerez', 'andalucia,al-andalus,guadalquivir'],
  ['El Algarve', 37.3, -8, 'iberia', 'arabe 86 bereber 8 judio 4 gallego 2', 'Silves,Faro,Tavira,Mértola', ''],
  ['Baleares', 39.6, 2.9, 'iberia', 'arabe 82 bereber 13 judio 5', 'Mallorca,Menorca,Ibiza,Inca,Sóller,Alcudia', 'tramontana,palma'],
  ['El Magreb', 33, -5, 'iberia', 'bereber 62 arabe 33 judio 5', 'Fez,Marrakech,Mequinez,Salé,Ceuta,Siyilmasa', 'tafilalt,atlas'],
  ['Labort y Bayona', 43.35, -1.4, 'provenza', 'vasco 75 gascon 23 judio 2', 'Bayona,Ustaritz,Mauleón,San Juan de Pie de Puerto', ''],
  ['Gascuña', 43.6, -0.1, 'provenza', 'gascon 90 vasco 4 occitano 4 judio 2', 'Auch,Dax,Pau,Lourdes,Tarbes,Oloron,Lectoure', 'bearn,bigorra,bigorre'],
  ['Tolosa', 43.6, 1.5, 'provenza', 'occitano 92 gascon 4 judio 3 frances 1', 'Tolosa,Albi,Foix,Montauban,Pamiers,Castres,Moissac', 'toulouse'],
  ['Languedoc', 43.5, 3.2, 'provenza', 'occitano 90 judio 6 catalan 3 arabe 1', 'Carcasona,Narbona,Béziers,Montpellier,Nimes,Minerve', 'cevenas,corbieres'],
  ['Rosellón', 42.6, 2.7, 'provenza', 'catalan 82 occitano 13 judio 5', 'Perpiñán,Elna,Prades,Colliure', 'conflent'],
  ['Provenza', 43.7, 5.4, 'provenza', 'occitano 88 judio 6 lombardo 6', 'Marsella,Arlés,Aviñón,Aix,Tolón,Orange,Niza', 'camarga'],
  ['Lemosín, Auvernia y Guyena', 45.2, 1.3, 'provenza', 'occitano 94 frances 5 judio 1', 'Limoges,Clermont,Burdeos,Périgueux,Cahors,Aurillac', 'aquitania,quercy,perigord'],
  ['Poitou', 46.5, 0, 'provenza', 'frances 70 occitano 28 judio 2', 'Poitiers,La Rochelle,Niort,Lusignan', 'saintonge'],
  ['El Delfinado', 45.1, 5.3, 'provenza', 'francoprovenzal 73 occitano 24 judio 3', 'Vienne,Grenoble,Valence,Die,Lyon', 'delfinado,dauphine'],
  ['Normandía', 49.2, 0, 'normandia', 'normando 94 frances 3 judio 3', 'Ruán,Caen,Bayeux,Évreux,Lisieux,Avranches', 'normandy'],
  ['La Bretaña bretona', 48.3, -4, 'normandia', 'breton 96 frances 4', 'Quimper,Brest,Morlaix,Carhaix,Vannes', 'bretaña,brittany,finisterre'],
  ['La Bretaña francesa', 48.1, -2, 'normandia', 'frances 72 breton 28', 'Rennes,Nantes,Dol,Saint-Malo,Dinan', ''],
  ['París y la Isla de Francia', 48.8, 2.4, 'normandia', 'frances 94 judio 3 flamenco 1 lombardo 1 ingles 1', 'París,Chartres,Orleans,Étampes,Senlis,Melun', 'isla de francia'],
  ['Picardía y Artois', 49.9, 2.7, 'normandia', 'frances 96 flamenco 3 judio 1', 'Amiens,Arras,Laon,Beauvais,Noyon', 'ponthieu'],
  ['Flandes', 51, 3.2, 'normandia', 'flamenco 88 frances 11 judio 1', 'Brujas,Gante,Ypres,Lille,Courtrai', 'flanders'],
  ['Champaña', 48.5, 4.2, 'normandia', 'frances 94 judio 4 lombardo 2', 'Troyes,Reims,Provins,Châlons,Langres', 'champagne'],
  ['Borgoña', 47.2, 4.6, 'normandia', 'frances 82 francoprovenzal 15 judio 3', 'Dijon,Autun,Cluny,Auxerre,Vézelay,Besançon', 'burgundy,morvan'],
  ['Anjou y el Loira', 47.4, 0.3, 'normandia', 'frances 97 judio 3', 'Angers,Tours,Le Mans,Blois,Chinon,Saumur', 'turena,maine'],
  ['Lorena', 48.8, 6.2, 'rin', 'frances 62 aleman 35 judio 3', 'Metz,Toul,Nancy,Verdún,Épinal', 'lorraine'],
  ['Renania', 50.5, 7.2, 'rin', 'aleman 95 judio 4 frances 1', 'Colonia,Maguncia,Tréveris,Bonn,Worms,Fráncfort', 'rhine,rhineland'],
  ['Suabia y Alsacia', 48.4, 8.4, 'rin', 'aleman 96 judio 3 frances 1', 'Estrasburgo,Friburgo,Ulm,Augsburgo,Espira', 'selva negra,black forest,durenmar'],
  ['Baviera y Franconia', 48.8, 11.8, 'rin', 'aleman 96 judio 2 checo 2', 'Ratisbona,Núremberg,Bamberg,Wurzburgo,Passau', 'bavaria'],
  ['Brabante y Holanda', 51.6, 5, 'rin', 'flamenco 90 frances 7 judio 3', 'Lovaina,Bruselas,Amberes,Utrecht,Dordrecht,Lieja', ''],
  ['Frisia', 53.2, 5.8, 'rin', 'frisio 90 bajoaleman 10', 'Stavoren,Groninga,Emden,Dokkum', 'friesland'],
  ['Sajonia', 52.1, 10, 'rin', 'bajoaleman 96 judio 2 eslavo 2', 'Brunswick,Goslar,Magdeburgo,Hildesheim,Bremen,Paderborn', 'harz,westfalia'],
  ['Turingia y Misnia', 51, 12, 'rin', 'aleman 82 eslavo 16 judio 2', 'Érfurt,Meissen,Eisenach,Naumburgo,Leipzig', 'thuringia'],
  ['Holstein y Mecklemburgo', 53.9, 11.8, 'rin', 'eslavo 50 bajoaleman 46 danes 4', 'Lübeck,Rostock,Wismar,Schwerin,Hamburgo', 'mecklenburg'],
  ['Brandeburgo', 52.4, 13.5, 'rin', 'eslavo 55 bajoaleman 44 judio 1', 'Brandeburgo,Spandau,Stendal,Köpenick', 'lusacia'],
  ['Pomerania', 54, 16.5, 'rin', 'eslavo 88 bajoaleman 10 danes 2', 'Stettin,Danzig,Kolberg,Wolin', 'rügen'],
  ['Dinamarca', 55.7, 11, 'rin', 'danes 96 bajoaleman 4', 'Roskilde,Ribe,Lund,Odense,Viborg', 'jutlandia'],
  ['Bohemia', 50, 14.5, 'rin', 'checo 90 aleman 8 judio 2', 'Praga,Kutná Hora,Pilsen,Litomerice,Hradec', 'irencillia'],
  ['Moravia', 49.3, 17, 'rin', 'checo 92 aleman 6 judio 2', 'Brno,Olomouc,Znojmo,Jihlava', ''],
  ['Silesia', 51, 17, 'rin', 'polaco 86 aleman 12 judio 2', 'Breslavia,Legnica,Opole,Glogau', ''],
  ['La Suiza alemana', 47.2, 8.4, 'alpes', 'aleman 93 francoprovenzal 4 lombardo 3', 'Zúrich,Berna,Lucerna,Basilea,San Galo', 'suiza,switzerland'],
  ['Ginebra y Vaud', 46.4, 6.7, 'alpes', 'francoprovenzal 95 aleman 5', 'Ginebra,Lausana,Sion,Friburgo de Uechtland', 'valais'],
  ['Grisones', 46.7, 9.7, 'alpes', 'retorromance 80 aleman 14 lombardo 6', 'Coira,Disentis,Zuoz,Ilanz', 'engadina,valnastium'],
  ['El Tirol y Salzburgo', 47.3, 12.5, 'alpes', 'aleman 92 esloveno 4 lombardo 4', 'Salzburgo,Innsbruck,Brixen,Bolzano,Berchtesgaden', 'tyrol'],
  ['Austria', 48.1, 15.8, 'alpes', 'aleman 94 hungaro 3 checo 2 judio 1', 'Viena,Melk,Krems,Linz,Graz', ''],
  ['Carintia y Carniola', 46.3, 14.5, 'alpes', 'esloveno 72 aleman 28', 'Liubliana,Villach,Kranj,Ptuj,Klagenfurt', ''],
  ['Saboya y Aosta', 45.6, 7, 'alpes', 'francoprovenzal 92 lombardo 8', 'Chambéry,Aosta,Susa,Annecy', 'savoy'],
  ['Lombardía y Piamonte', 45.2, 9.3, 'roma', 'lombardo 96 aleman 2 judio 2', 'Milán,Pavía,Bérgamo,Cremona,Turín,Como', 'lombardia,piedmont'],
  ['Génova y Liguria', 44.3, 9, 'roma', 'lombardo 95 occitano 3 judio 2', 'Génova,Savona,Albenga,Rapallo', ''],
  ['Venecia y el Véneto', 45.5, 12, 'roma', 'veneciano 94 aleman 3 romaico 2 judio 1', 'Venecia,Padua,Verona,Treviso,Vicenza', 'verditius,friuli'],
  ['Emilia y Romaña', 44.5, 11.3, 'roma', 'lombardo 96 judio 3 aleman 1', 'Bolonia,Módena,Rávena,Parma,Ferrara', ''],
  ['Toscana', 43.5, 11.2, 'roma', 'toscano 97 judio 3', 'Florencia,Siena,Pisa,Luca,Arezzo,Volterra', 'tuscany'],
  ['Roma y Umbría', 42.1, 12.7, 'roma', 'italiano 93 judio 6 romaico 1', 'Roma,Viterbo,Perugia,Asís,Tívoli,Spoleto', 'lacio'],
  ['Nápoles y la Campania', 41, 14.5, 'roma', 'napolitano 92 judio 4 romaico 4', 'Nápoles,Salerno,Capua,Amalfi,Benevento', 'vesubio,harco'],
  ['Apulia', 41, 16.6, 'roma', 'napolitano 78 romaico 14 judio 6 normando 2', 'Bari,Trani,Foggia,Barletta,Melfi', 'puglia'],
  ['Calabria y el Salento', 39.4, 16.9, 'roma', 'romaico 55 napolitano 38 judio 4 normando 2 arabe 1', 'Reggio,Otranto,Rossano,Cosenza,Lecce,Gerace', ''],
  ['La Sicilia oriental', 37.9, 14.9, 'roma', 'romaico 38 siciliano 35 arabe 20 judio 4 normando 3', 'Mesina,Catania,Siracusa,Taormina,Enna', 'etna'],
  ['La Sicilia occidental', 37.8, 13.2, 'roma', 'arabe 62 siciliano 22 romaico 10 judio 5 normando 1', 'Palermo,Trápani,Agrigento,Corleone,Monreale', 'sicilia'],
  ['Cerdeña', 40, 9, 'roma', 'sardo 94 toscano 4 lombardo 2', 'Cáller,Oristán,Sácer,Torres', ''],
  ['Córcega', 42.1, 9.1, 'roma', 'corso 92 toscano 4 lombardo 4', 'Bonifacio,Aleria,Corte,Nebbio', ''],
  ['Malta', 35.9, 14.4, 'roma', 'arabe 88 siciliano 8 romaico 2 judio 2', 'Medina,Birgu,Gozo', ''],
  ['Constantinopla', 41.1, 29, 'tebas', 'romaico 82 veneciano 4 armenio 4 frances 3 judio 3 turco 2 bulgaro 2', 'Constantinopla,Gálata,Selimbria,Crisópolis', 'constantinople,bosforo'],
  ['Tracia', 41.8, 26, 'tebas', 'romaico 65 bulgaro 30 armenio 3 valaco 2', 'Adrianópolis,Filipópolis,Galípoli,Aenos', 'thrace'],
  ['Macedonia y Tesalónica', 40.8, 22.7, 'tebas', 'romaico 52 bulgaro 36 valaco 6 judio 3 armenio 3', 'Tesalónica,Serres,Berea,Ocrida,Castoria', 'athos'],
  ['Tesalia, Beocia y el Ática', 38.7, 22.9, 'tebas', 'romaico 88 valaco 5 albanes 2 judio 2 frances 2 veneciano 1', 'Tebas,Atenas,Larisa,Delfos,Calcis', 'thebes'],
  ['El Peloponeso', 37.3, 22.3, 'tebas', 'romaico 88 eslavo 6 frances 4 judio 2', 'Corinto,Patras,Esparta,Monemvasia,Modona', 'morea'],
  ['Epiro y Albania', 40.5, 20, 'tebas', 'albanes 52 romaico 32 valaco 8 serbio 8', 'Durazzo,Arta,Ioánina,Kruja,Avlona', ''],
  ['Creta y las islas griegas', 35.6, 25.4, 'tebas', 'romaico 94 veneciano 5 judio 1', 'Candía,Naxos,Rodas,Quíos,La Canea', 'creta,crete'],
  ['Nicea y el Asia griega', 39, 28.7, 'tebas', 'romaico 72 turco 25 armenio 3', 'Nicea,Esmirna,Éfeso,Prusa,Filadelfia', 'anatolia occidental'],
  ['Bulgaria', 42.9, 25, 'tebas', 'bulgaro 78 valaco 8 romaico 8 cumano 6', 'Tarnovo,Sofía,Varna,Preslav,Vidin', ''],
  ['Serbia', 43.4, 20.8, 'tebas', 'serbio 88 valaco 8 hungaro 2 romaico 2', 'Ras,Nis,Prizren,Studenica,Kotor', ''],
  ['Anatolia', 39, 33.5, 'levante', 'romaico 40 turco 35 armenio 22 siriaco 3', 'Iconio,Cesarea,Ancira,Sebaste', 'capadocia'],
  ['Hungría', 47.2, 19.3, 'transilvania', 'hungaro 79 eslavo 9 aleman 5 cumano 5 judio 2', 'Buda,Esztergom,Székesfehérvár,Pécs,Eger,Győr', ''],
  ['La Alta Hungría', 48.7, 19.3, 'transilvania', 'eslavo 70 hungaro 22 aleman 8', 'Nitra,Presburgo,Trencin,Kosice', 'tatra'],
  ['Transilvania', 46.4, 24.3, 'transilvania', 'hungaro 45 valaco 28 aleman 15 eslavo 10 cumano 2', 'Hermannstadt,Kronstadt,Cluj,Alba Julia,Bistritz', 'coeris,maramures,carpatos'],
  ['Valaquia y Moldavia', 45, 26.4, 'transilvania', 'valaco 52 cumano 28 bulgaro 20', 'Argeș,Câmpulung,Severin,Galati', ''],
  ['Croacia', 45.5, 16.2, 'transilvania', 'croata 93 hungaro 4 aleman 3', 'Zagreb,Sisak,Karlobag,Krizevci', 'eslavonia'],
  ['Dalmacia', 43.6, 16.3, 'transilvania', 'croata 66 dalmata 28 veneciano 6', 'Split,Zadar,Ragusa,Trogir,Sebenico', ''],
  ['Bosnia', 44.2, 18, 'transilvania', 'croata 50 serbio 45 valaco 5', 'Visoko,Jajce,Srebrenica,Zenica', ''],
  ['Nóvgorod y Pskov', 58, 30.5, 'novgorod', 'ruso 78 carelio 16 aleman 3 sueco 3', 'Nóvgorod,Pskov,Ládoga,Staraya Rusa', 'novgorod'],
  ['Carelia', 61.5, 32.5, 'novgorod', 'carelio 82 ruso 18', 'Korela,Oneg,Sortavala', ''],
  ['Kiev', 50.4, 30.5, 'novgorod', 'ruso 90 cumano 6 judio 3 armenio 1', 'Kiev,Chernígov,Pereyáslav,Kániv', ''],
  ['Vladímir y Súzdal', 56.2, 40, 'novgorod', 'ruso 97 cumano 3', 'Vladímir,Súzdal,Rostov,Riazán,Yaroslavl', ''],
  ['Galitzia y Volinia', 49.7, 24.5, 'novgorod', 'ruso 88 polaco 6 judio 2 hungaro 2 armenio 2', 'Hálych,Przemysl,Chelm,Lutsk', ''],
  ['Pólotsk y Smolensk', 55, 30, 'novgorod', 'ruso 86 lituano 9 leton 5', 'Pólotsk,Smolensk,Vítebsk,Minsk', ''],
  ['La estepa', 47.8, 36, 'novgorod', 'cumano 86 ruso 14', 'Sharukán,Sudak,Tmutarakán', 'crimea'],
  ['La Pequeña Polonia', 50.2, 20.3, 'novgorod', 'polaco 92 aleman 5 judio 3', 'Cracovia,Sandomierz,Wiślica,Tarnów', ''],
  ['La Gran Polonia y Mazovia', 52.4, 18.8, 'novgorod', 'polaco 94 aleman 3 judio 1 prusiano 2', 'Poznan,Gniezno,Płock,Kalisz,Czersk', 'polonia,poland'],
  ['Prusia', 54.3, 20.8, 'novgorod', 'prusiano 94 polaco 3 bajoaleman 3', 'Truso,Romowe,Tilsit,Sambia', ''],
  ['Lituania', 55, 24, 'novgorod', 'lituano 94 ruso 6', 'Kernave,Vilna,Trakai,Medininkai', ''],
  ['Livonia', 56.9, 24.8, 'novgorod', 'livonio 48 leton 40 bajoaleman 10 ruso 2', 'Üxküll,Riga,Turaida,Wenden', ''],
  ['Curlandia', 56.7, 22, 'novgorod', 'leton 90 livonio 9 bajoaleman 1', 'Kuldiga,Grobina,Talsi', ''],
  ['Estonia', 58.7, 25.7, 'novgorod', 'estonio 97 ruso 3', 'Reval,Dorpat,Fellin,Ösel', ''],
  ['Finlandia', 61.2, 23.5, 'novgorod', 'finlandes 92 sueco 8', 'Turku,Hameenlinna,Köyliö', ''],
  ['Suecia', 59.5, 16.5, 'novgorod', 'sueco 98 finlandes 1 bajoaleman 1', 'Upsala,Sigtuna,Skara,Linköping', ''],
  ['Londres y el sur de Inglaterra', 51.3, -0.9, 'stonehenge', 'ingles 91 normando 8 judio 1', 'Londres,Winchester,Canterbury,Oxford,Salisbury,Dover', 'inglaterra,england,kent,wessex'],
  ['El centro de Inglaterra', 52.6, -1.6, 'stonehenge', 'ingles 94 normando 6', 'Warwick,Coventry,Leicester,Nottingham,Lincoln', 'midlands'],
  ['Anglia Oriental', 52.5, 0.9, 'stonehenge', 'ingles 92 normando 5 flamenco 2 judio 1', 'Norwich,Cambridge,Ely,Ipswich,Lynn', 'anglia,norfolk'],
  ['Yorkshire y Durham', 54.2, -1.6, 'stonehenge', 'ingles 93 normando 6 judio 1', 'York,Durham,Whitby,Ripon,Newcastle', 'northumbria'],
  ['Cumbria', 54.5, -3, 'stonehenge', 'ingles 72 nordico 20 normando 5 gaelico 3', 'Carlisle,Kendal,Penrith,Keswick', ''],
  ['Devon y Somerset', 50.95, -3.4, 'stonehenge', 'ingles 94 normando 5 cornico 1', 'Exeter,Wells,Bath,Glastonbury,Bristol', 'dartmoor'],
  ['Cornualles', 50.3, -4.9, 'stonehenge', 'cornico 78 ingles 19 normando 3', 'Bodmin,Launceston,Tintagel,Truro', 'cornwall'],
  ['El norte de Gales', 52.9, -3.9, 'stonehenge', 'gales 96 ingles 3 normando 1', 'Bangor,Conwy,Harlech,Caernarfon', 'gwynedd,snowdon,gales'],
  ['El sur de Gales', 51.8, -4, 'stonehenge', 'gales 76 ingles 12 flamenco 7 normando 5', 'Cardiff,Pembroke,Carmarthen,Swansea', 'glamorgan'],
  ['La Marca galesa', 52.4, -2.9, 'stonehenge', 'ingles 66 gales 28 normando 6', 'Hereford,Shrewsbury,Ludlow,Chester', ''],
  ['Leinster', 53.1, -6.6, 'hibernia', 'irlandes 66 ingles 17 nordico 8 normando 5 gales 4', 'Dublín,Kildare,Wexford,Kilkenny,Glendalough', 'dublin'],
  ['Munster', 52.2, -8.6, 'hibernia', 'irlandes 88 ingles 6 normando 3 nordico 3', 'Cork,Limerick,Cashel,Waterford,Lismore', ''],
  ['Connacht', 53.7, -9, 'hibernia', 'irlandes 100', 'Galway,Tuam,Roscommon,Cong,Sligo', 'connaught'],
  ['Úlster', 54.6, -6.8, 'hibernia', 'irlandes 90 ingles 6 normando 2 gaelico 2', 'Armagh,Derry,Downpatrick,Carrickfergus', 'ulster'],
  ['La isla de Man', 54.2, -4.5, 'loch-leglean', 'gaelico 58 nordico 42', 'Peel,Rushen,Maughold', 'isle of man'],
  ['Lothian y la frontera', 55.8, -3, 'loch-leglean', 'ingles 66 gaelico 24 normando 6 flamenco 4', 'Edimburgo,Roxburgh,Melrose,Berwick,Glasgow', 'lowlands'],
  ['Galloway', 55.1, -4.3, 'loch-leglean', 'gaelico 82 ingles 8 nordico 7 normando 3', 'Whithorn,Kirkcudbright,Dumfries', ''],
  ['Las Tierras Altas', 57, -4.6, 'loch-leglean', 'gaelico 96 normando 2 ingles 2', 'Inverness,Lochaber,Atholl,Dunkeld', 'highlands,escocia,scotland'],
  ['Moray y Aberdeen', 57.4, -2.8, 'loch-leglean', 'gaelico 82 ingles 8 normando 5 flamenco 5', 'Elgin,Aberdeen,Banff,Forres', ''],
  ['Las Hébridas', 57.5, -7, 'loch-leglean', 'gaelico 55 nordico 45', 'Islay,Skye,Lewis,Iona,Mull', 'hebridas,hebrides'],
  ['Orcadas, Shetland y Caithness', 59.3, -2.8, 'loch-leglean', 'nordico 92 gaelico 8', 'Kirkwall,Birsay,Wick,Scalloway', 'orkney'],
  ['Noruega', 60.5, 8, '', 'noruego 100', 'Bergen,Nidaros,Oslo,Stavanger', ''],
  ['Islandia', 64.9, -19, '', 'islandes 100', 'Skálholt,Hólar,Oddi,Reykholt', 'iceland'],
  ['Jerusalén', 31.8, 35.2, 'levante', 'arabe 82 frances 5 romaico 4 judio 3 armenio 3 siriaco 3', 'Jerusalén,Belén,Nablus,Hebrón,Jericó', 'jerusalem'],
  ['Acre y la costa', 32.8, 35, 'levante', 'arabe 60 frances 22 veneciano 4 romaico 4 judio 4 lombardo 3 armenio 3', 'Acre,Tiro,Haifa,Cesarea,Jaffa', 'acre'],
  ['Trípoli y el Líbano', 34.3, 35.9, 'levante', 'arabe 72 siriaco 14 frances 9 romaico 3 armenio 2', 'Trípoli,Biblos,Tortosa de Siria,Beirut', 'libano,lebanon'],
  ['Antioquía', 36.1, 36.1, 'levante', 'romaico 34 armenio 28 arabe 20 frances 10 siriaco 8', 'Antioquía,Laodicea,San Simeón', 'antioch'],
  ['Cilicia', 37, 35.4, 'levante', 'armenio 66 romaico 18 turco 6 siriaco 6 frances 4', 'Tarso,Sis,Adana,Mamistra', 'armenia'],
  ['Edesa', 37.2, 38.8, 'levante', 'armenio 40 siriaco 32 arabe 18 turco 10', 'Edesa,Harrán,Samosata,Turbessel', ''],
  ['Alepo', 36, 37.3, 'levante', 'arabe 74 siriaco 10 turco 8 armenio 5 judio 3', 'Alepo,Hama,Homs,Manbij', 'aleppo'],
  ['Damasco', 33.4, 36.6, 'levante', 'arabe 88 siriaco 4 turco 4 judio 4', 'Damasco,Bosra,Baalbek,Malula', 'damascus'],
  ['Egipto', 30.3, 31.2, 'levante', 'arabe 83 copto 12 judio 2 turco 2 romaico 1', 'El Cairo,Alejandría,Damieta,Fustat', 'egypt,cairo'],
  ['Chipre', 35.1, 33.2, 'levante', 'romaico 88 frances 5 siriaco 4 armenio 3', 'Nicosia,Limasol,Famagusta,Pafos', 'cyprus'],
  ['Túnez', 35.8, 10, '', 'arabe 72 bereber 25 judio 3', 'Túnez,Kairuán,Mahdía,Susa de Túnez', 'ifriqiya'],
  ['El Magreb central', 36, 3, '', 'bereber 68 arabe 29 judio 3', 'Bugía,Argel,Tremecén,Orán', '']
].map(([n, lat, lon, trib, mez, lug, otras]) => ({ n, lat, lon, trib, mez: Object.fromEntries((mez.match(/\S+ \d+/g) || []).map(p => { const [k, w] = p.split(' '); return [k, Number(w)]; })), lugares: lug.split(','), claves: [n.replace(/^(La|El|Las|Los) /, '')].concat(lug.split(','), otras ? otras.split(',') : []).flatMap(x => x.split(/ y (?:el |la |las |los )?|, /)).map(norm).filter(x => x.length > 3) }));

// (palabras que son un lugar pero también algo corriente en una descripción: «junto al faro», «las torres»)
const COMUN = new Set(['torres', 'corte', 'toro', 'faro', 'medina', 'santiago', 'sort', 'enna', 'ribera']);
/* la zona de una alianza: { coords, mapa, lugar, trib }; null si no hay forma de saberlo. Entre varias que encajan, primero las de su Tribunal */
function zonaDe(a) {
  const co = coordsDe(a.coords) || coordsDe(a.mapa);
  if (co) {
    const d = z => Math.hypot(z.lat - co.lat, (z.lon - co.lon) * Math.cos(co.lat * Math.PI / 180));
    return ZONAS.reduce((m, z) => (d(z) < d(m) ? z : m));
  }
  const t = ' ' + norm(a.lugar).replace(/\b3\b/g, 'tres').replace(/[^a-z0-9ñ]+/g, ' ') + ' ';
  const vale = z => { const n = z.claves.filter(c => !COMUN.has(c) && t.includes(' ' + c.replace(/[^a-z0-9ñ]+/g, ' ').trim() + ' ')).join('').length; return n && z.trib === a.trib ? n + 1000 : n; };
  const L = ZONAS.map(z => [vale(z), z]).filter(x => x[0]).sort((p, q) => q[0] - p[0]);
  return L.length ? L[0][1] : null;
}
/* de dónde es la gente: { n, mez, lugares } de una zona o, sin saberla, de todo su Tribunal ({ mez, zonas }: cada nombre sale de una de ellas) */
function gentes(z, trib) {
  if (z) return z;
  const L = trib ? ZONAS.filter(y => y.trib === trib) : [], M = L.length ? L : ZONAS, mez = {};
  M.forEach(y => Object.entries(y.mez).forEach(([k, w]) => { mez[k] = (mez[k] || 0) + w / M.length; }));
  return { n: '', mez, zonas: M };
}
/* las mismas, sin musulmanes ni judíos: para un sacerdote, un capellán o un señor feudal; null si no queda nadie */
const NO_CRIST = ['arabe', 'bereber', 'turco', 'judio', 'cumano'];
function soloCristianos(G) {
  const mez = Object.fromEntries(Object.entries(G.mez).filter(([k]) => !NO_CRIST.includes(k)));
  if (!Object.keys(mez).length) return null;
  return Object.assign({}, G, { mez }, G.zonas ? { zonas: G.zonas.map(soloCristianos).filter(Boolean) } : {});
}
const PUEBLO = { judio: 'judío', copto: 'copto' };
const lenguaDe = (k, G) => LENGUAS[k][0] || LENGUAS[Object.entries(G.mez).filter(([y]) => LENGUAS[y][0]).sort((a, b) => b[1] - a[1])[0][0]][0];
/* «aragonés 72 %, gascón 8 %…», de más a menos */
const mezclaTxt = G => Object.entries(G.mez).filter(([, w]) => w >= 1).sort((a, b) => b[1] - a[1]).map(([k, w]) => (PUEBLO[k] ? PUEBLO[k] + 's' : LENGUAS[k][0].toLowerCase()) + ' ' + Math.round(w) + ' %').join(', ');
const MOTE = [['el Rojo', 'la Roja'], ['el Viejo', 'la Vieja'], ['el Manco', 'la Manca'], ['el Callado', 'la Callada'], ['el Zurdo', 'la Zurda'], ['el Tuerto', 'la Tuerta'], ['el Moreno', 'la Morena'], ['el Chico', 'la Chica'], ['el Cojo', 'la Coja'], ['el Rubio', 'la Rubia'], ['el Largo', 'la Larga'], ['el Bueno', 'la Buena']];
const uno = L => L[Math.floor(Math.random() * L.length)];
const lista = t => t.split(' ').map(x => x.replace(/_/g, ' '));
// (the first names of each list come out more often, as they did)
const corriente = t => { const L = lista(t); return L[Math.floor(L.length * Math.pow(Math.random(), 1.6))]; };

/* un nombre: { n, lengua (la materna, para la ficha), pueblo (la clave) }. g: 'm' | 'f'; G: gentes(); usados: Set de los que ya hay (en minúsculas) */
function nombreLocal(g, G, usados, clave) {
  if (G.zonas) { const L = G.zonas.filter(z => !clave || z.mez[clave]); return nombreLocal(g, uno(L.length ? L : G.zonas), usados, clave); }
  const i = g === 'f' ? 1 : 0;
  let r = Math.random() * Object.values(G.mez).reduce((s, w) => s + w, 0);
  const k = clave && LENGUAS[clave] ? clave : (Object.entries(G.mez).find(([, w]) => (r -= w) <= 0) || Object.entries(G.mez)[0])[0], [, m, f, pad] = LENGUAS[k];
  let n = '';
  for (let v = 0; v < 12; v++) {
    const p = corriente(i ? f : m), d = Math.random(), q = v > 3 ? 0.55 : 0.8;   // (if it is taken, a surname is likelier)
    let ap = '';
    if (pad && pad[i] != null && d < 0.4 * (0.8 / q)) { const y = uno(lista(pad[2])); if (norm(y)[0] !== norm(p)[0]) ap = pad[i] + y + pad[3 + i]; }
    else if (d < 0.62 * (0.8 / q)) ap = 'de ' + uno(G.lugares);
    else if (d < 0.76 * (0.8 / q)) ap = uno(MOTE)[i];
    n = p + (ap ? ' ' + ap : '');
    if (!usados || !usados.has(norm(n))) break;
  }
  if (usados) usados.add(norm(n));
  return { n, lengua: lenguaDe(k, G), pueblo: k };
}

export { gentes, mezclaTxt, nombreLocal, soloCristianos, ZONAS, zonaDe };
