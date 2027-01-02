# -*- coding: utf-8 -*-
"""Genera viaje/villas.json: las poblaciones del mapa de viaje que roads.json no trae por estar lejos de una calzada.

Dos fuentes:
- Buringh, «European urban population, 700-2000» (CC0, vía Stadestér): las ciudades que se quedaron fuera, con sus habitantes.
- Una lista a mano de villas y ciudades medievales importantes sin cifra de habitantes; su posición sale de Wikipedia.

Uso: python herramientas/villas_viaje.py   (necesita red; avisa de lo que no encuentra o cae fuera de su región)

Lista: «*» delante = ya figura en el año 1000; «>1300» o «>1400» detrás = desde ese año; si no, desde 1200.
«Nombre=Título» cuando el artículo de la Wikipedia en español se llama de otra forma; «Nombre=en:Título», el de la Wikipedia en inglés.
"""
import json, math, os, re, sys, time, urllib.parse, urllib.request

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'viaje')
UA = {'User-Agent': 'villas-mapa/1.0'}
ANOS = ['1000', '1200', '1300', '1400']
CERCA = 4   # km: más cerca que esto de una que ya está, es la misma

# (país, caja lon0, lat0, lon1, lat1, villas)
LISTA = [
('Spain', -2.3, 39.8, .8, 43.0, '''Aínsa=Aínsa-Sobrarbe; *Jaca; *Graus; Benabarre; *Boltaña; *Monzón=en:Monzón; Tamarite de Litera; Sariñena; Ejea de los Caballeros; Tauste;
Sos del Rey Católico; Uncastillo; *Borja=Borja (Zaragoza); *Daroca; Ateca; Ayerbe; *Alquézar; *Loarre; *Roda de Isábena; Bielsa; Benasque; Biescas; Canfranc;
Ansó; Hecho=Valle de Hecho; Berdún; Zuera; *Belchite; Híjar; Montalbán=Montalbán (Teruel); *Albarracín; Mora de Rubielos; Rubielos de Mora; Cantavieja; Mosqueruela; Valderrobres;
Calaceite; Cariñena; La Almunia de Doña Godina; Épila; Ricla; *Alagón=en:Alagón, Zaragoza; Magallón; Almudévar; Bolea; Naval=Naval (Huesca); Torla=Torla-Ordesa; Broto; Luesia; Sádaba'''),
('Spain', -2.6, 41.8, -.6, 43.4, '''*Estella; *Sangüesa; Olite; Puente la Reina; Los Arcos=Los Arcos (Navarra); Viana=Viana (Navarra); Lumbier; Roncesvalles; Ochagavía;
Isaba; Corella; Cascante; Monreal=Monreal (Navarra); Artajona; Peralta=Peralta (Navarra); Aoiz; Elizondo'''),
('Spain', .2, 40.4, 3.4, 42.95, '''*Berga=Berga (Barcelona); *Ripoll; *Besalú; *Solsona; *Cardona=Cardona (Barcelona); *La Seu d'Urgell=Seo de Urgel; *Balaguer; Agramunt; Tàrrega=Tárrega; Montblanc; Tremp; Sort;
Vielha=Viella; Camprodon=Camprodón; *Banyoles=Bañolas; *Castelló d'Empúries=Castellón de Ampurias; *Peralada; Granollers; Vilafranca del Penedès=Villafranca del Panadés; Falset;
Gandesa; *Guissona; *Bagà; *Organyà=Orgañá; El Pont de Suert; Esterri d'Àneu=Esterri de Aneu; *Sant Joan de les Abadesses=San Juan de las Abadesas; Hostalric; Torroella de Montgrí; Santa Coloma de Queralt;
Prades=Prades (Tarragona); Ulldecona; *Flix; *Àger=Áger; *Llívia; Cadaqués; *Sant Feliu de Guíxols=San Feliú de Guixols; Amposta; Martorell; Ribes de Freser; La Pobla de Segur=Puebla de Segur>1300'''),
('Spain', -1.6, 38.0, .8, 40.9, '''*Peñíscola; Sant Mateu=San Mateo (Castellón); *Sagunto; *Onda=Onda (Castellón); *Jérica; *Chelva; Ademuz; *Cocentaina; Biar; Bocairent=Bocairente; *Alpuente; Cofrentes; Buñol;
Ares del Maestrat=Ares del Maestre; Calp=Calpe; Guardamar del Segura>1300; Sueca; Culla'''),
('Spain', -5.05, 40.7, -1.6, 43.1, '''*Sepúlveda; Pedraza=en:Pedraza, Segovia; *Cuéllar; *Peñafiel; *Ayllón; Riaza; *San Esteban de Gormaz; *El Burgo de Osma; Almazán; *Medinaceli; *Berlanga de Duero; *Sigüenza; *Atienza;
*Molina de Aragón; Brihuega; Cifuentes; Hita; Uceda; *Buitrago del Lozoya; *Arévalo; Olmedo=en:Olmedo, Spain; *Coca=Coca (Segovia); *Íscar; *Portillo=Portillo (Valladolid); *Roa; *Lerma=en:Lerma, Province of Burgos; *Covarrubias; *Santo Domingo de Silos=en:Santo Domingo de Silos;
*Frías=en:Frías, Province of Burgos; *Oña; Medina de Pomar; *Miranda de Ebro; *Briviesca; *Pancorbo; *Castrojeriz; *Carrión de los Condes; *Saldaña; *Cervera de Pisuerga; *Aguilar de Campoo; *Dueñas; Torquemada=Torquemada (Palencia); Astudillo;
Haro=Haro (La Rioja); Santo Domingo de la Calzada; *Arnedo; Navarrete; *Belorado; *Cogolludo; Cerezo de Río Tirón; Villadiego; Sasamón; *Salas de los Infantes; Maderuelo; Fuentidueña; Madrigal de las Altas Torres'''),
('Spain', -4.9, 42.3, -1.6, 43.6, '''Potes; San Vicente de la Barquera; Laredo=en:Laredo, Cantabria; Castro Urdiales; *Santillana del Mar; *Santoña; Reinosa; Orduña; Balmaseda; Bermeo; Durango=Durango (Vizcaya); Gernika=en:Guernica>1400; Hondarribia=Fuenterrabía; Getaria=Guetaria;
Salvatierra=Salvatierra (Álava); Laguardia=Laguardia (Álava); Mondragón>1300; Bergara=Vergara (Guipúzcoa)>1300; Mutriku=Motrico; Lekeitio=Lequeitio>1400; Oñati=Oñate; Zarautz=Zarauz>1300; Segura=Segura (Guipúzcoa)>1300; Ordizia=Villafranca de Ordizia>1300'''),
('Spain', -7.6, 38.9, -4.7, 42.8, '''*Benavente=Benavente (Zamora); Villafranca del Bierzo; *Ponferrada; La Bañeza; *Valencia de Don Juan; *Mansilla de las Mulas; *Sahagún=en:Sahagún, Spain; *Ledesma=en:Ledesma, Salamanca; *Alba de Tormes; *Puebla de Sanabria; Alcañices; Fermoselle; Mayorga;
*Coria=Coria (Cáceres); *Cáceres; Galisteo; Granadilla=Granadilla (Cáceres); *Alcántara; Valencia de Alcántara; *Montánchez; *Medellín=en:Medellín, Spain; Piedrahíta=Piedrahíta (Ávila); El Barco de Ávila; Arenas de San Pedro; Peñaranda de Bracamonte; Villalpando; Bembibre; Trevejo; Hervás;
Guadalupe=Guadalupe (Cáceres)>1400; San Felices de los Gallegos'''),
('Spain', -7.3, 42.9, -4.4, 43.7, '''Avilés; Llanes; Cangas del Narcea; Salas=Salas (Asturias); Villaviciosa=Villaviciosa (Asturias); Luarca; Ribadesella; *Grado=Grado (Asturias); *Pravia'''),
('Spain', -9.4, 41.8, -6.7, 43.85, '''Betanzos; Ribadavia; *Ribadeo; *Allariz; Noia=Noya; Muros=Muros (La Coruña); Melide=Mellid; Arzúa; *Sarria; *Portomarín=Puertomarín; Viana do Bolo=Viana del Bollo; Verín; Monterrei=Monterrey (Orense); *Celanova; Baiona=Bayona (Pontevedra); Cambados; Chantada;
Ortigueira; Pontedeume=Puentedeume; A Guarda=La Guardia (Pontevedra); Cedeira; Fisterra=Finisterre (La Coruña); O Cebreiro=en:O Cebreiro; Castro Caldelas; Redondela'''),
('Spain', -5.6, 37.8, -1.0, 40.9, '''Illescas=en:Illescas, Toledo; *Maqueda; *Escalona=Escalona (Toledo); Torrijos; *Calatrava la Vieja; Alarcos; *Uclés; Moya=Moya (Cuenca); *Cañete=Cañete (Cuenca); *Alarcón=Alarcón (Cuenca); Belmonte=Belmonte (Cuenca); Orgaz; *Chinchilla de Montearagón; *Alcalá del Júcar; Jorquera=Jorquera (Albacete); *Montiel; Alhambra=Alhambra (Ciudad Real); *Malagón; Almadén;
*Zorita de los Canes; Oropesa=Oropesa (Toledo); El Puente del Arzobispo>1400; Santa Olalla=Santa Olalla (Toledo); Priego=Priego (Cuenca); Buendía; *Segura de la Sierra; *Yeste; *Letur; *Tobarra; *Liétor; *Quesada=en:Quesada, Spain; *Iznatoraf; *Sabiote; Alcocer; Almonacid de Zorita; Calatrava la Nueva'''),
('Spain', -7.5, 36.0, -1.1, 39.0, '''Zafra; *Montemolín; Fregenal de la Sierra; *Reina=Reina (Badajoz); *Magacela; Aroche; *Niebla=en:Niebla, Spain; *Moguer; *Medina Sidonia; *Vejer de la Frontera; *Setenil de las Bodegas; *Zahara de la Sierra; Grazalema; *Jimena de la Frontera; Castellar de la Frontera; *Marbella; *Estepona;
*Coín; *Álora; *Comares; *Alhama de Granada; *Almuñécar; *Salobreña; *Berja; *Purchena; *Vera=en:Vera, Almería; *Mojácar; *Iznájar; *Íllora; *Moclín; *Huéscar; *Orce; Baños de la Encina; *Sanlúcar la Mayor; *Cazalla de la Sierra; Alanís; *Gaucín; *Casares=en:Casares, Málaga;
Torrox; Nerja; Órgiva; *Ugíjar; *Santisteban del Puerto; Belalcázar; *Santaella; *Palma del Río; Hornos; *Alhama de Murcia; *Aledo; *Cehegín; Calasparra; *Ricote; *Almodóvar del Río; *Bailén; *Alcaudete; *Arjonilla; *Lepe; *Gibraleón; *Cártama; *Ojén; Mazarrón>1400'''),
('Spain', 1.1, 38.5, 4.5, 40.2, '''Inca=Inca (Baleares); Pollença=Pollensa; Alcúdia=Alcudia; Artà=Artá; Sineu'''),
('Gibraltar', -5.5, 36.0, -5.2, 36.3, '''Gibraltar'''),
('Portugal', -9.6, 36.9, -6.1, 42.2, '''Valença=Valença (Portugal); Monção=Monção (Portugal); Melgaço=Melgaço (Portugal); Ponte de Lima; *Barcelos=Barcelos (Portugal); *Vila do Conde; Arcos de Valdevez; Montalegre; Mirandela; Mogadouro; Miranda do Douro; Torre de Moncorvo; *Freixo de Espada à Cinta; Vila Flor=Vila Flor (Portugal);
Pinhel; *Trancoso=en:Trancoso, Portugal; Guarda=en:Guarda, Portugal; *Almeida=Almeida (Portugal); *Celorico da Beira; Sabugal; Penamacor; Monsanto=Monsanto (Idanha-a-Nova); *Idanha-a-Velha; *Seia; *Gouveia=Gouveia (Portugal); Linhares=en:Linhares, Celorico da Beira; Belmonte=Belmonte (Portugal); *Penedono; Pombal=Pombal (Portugal); Alcobaça=Alcobaça (Portugal); *Torres Vedras; *Alenquer;
*Sintra; Torres Novas; *Ourém=Ourém (Portugal); *Marvão; Nisa; Crato=Crato (Portugal); Avis=en:Avis, Portugal; Évora Monte; Arraiolos; *Alcácer do Sal; *Palmela; *Santiago do Cacém; *Ourique; *Mértola; *Aljustrel; *Monsaraz; Mourão; Portel=Portel (Portugal); *Aljezur; *Albufeira; *Castro Marim; Sines; *Alvor;
Amarante=Amarante (Portugal); *Penafiel; *Caminha; Castelo Rodrigo; Vimioso; Vinhais'''),
('France', -2.0, 42.3, 4.3, 45.3, '''Mirepoix=Mirepoix (Ariège); *Foix; *Saint-Girons=Saint-Girons (Ariège); *Saint-Lizier; *Saint-Bertrand-de-Comminges; Saint-Gaudens; *Lourdes=en:Lourdes; Saint-Jean-Pied-de-Port=San Juan Pie de Puerto; Mauléon-Licharre; Navarrenx; *Saint-Sever=en:Saint-Sever; *Bazas; *La Réole; *Saint-Émilion; *Blaye;
*Sarlat-la-Canéda; *Rocamadour; *Gourdon=Gourdon (Lot); *Najac; *Conques; *Saint-Antonin-Noble-Val; Cordes-sur-Ciel>1300; Puylaurens; Montréal=Montréal (Aude); *Fanjeaux; Quillan; Villefranche-de-Conflent; Céret; *Elne; *Saint-Pons-de-Thomières; Aigues-Mortes>1300; Sauveterre-de-Béarn; *Saint-Savin=Saint-Savin (Altos Pirineos); *Ax-les-Thermes; Tarascon-sur-Ariège;
*Lézat-sur-Lèze; *Saint-Guilhem-le-Désert; *Alet-les-Bains; Lagrasse; Saint-Macaire; Penne-d'Agenais; *Souillac; Martel=en:Martel, Lot; Mur-de-Barrez; Espalion; Minerve=Minerve (Hérault); Revel=Revel (Alto Garona)>1400; Laruns; Arreau'''),
('France', -1.9, 45.0, 3.1, 47.7, '''*Cognac=Cognac (Charente); *Uzerche; *Ussel=Ussel (Corrèze); *Aubusson=en:Aubusson, Creuse; *Guéret; *Bellac; *Saint-Yrieix-la-Perche; *Thouars; *Parthenay; Bressuire; *Lusignan=Lusignan (Vienne); *Mirebeau=en:Mirebeau; *Ruffec=Ruffec (Charente); *Confolens; *Sancerre; *Argenton-sur-Creuse; *Saint-Savin-sur-Gartempe; *Melle=Melle (Deux-Sèvres); *Turenne=en:Turenne, Corrèze; *Brantôme=en:Brantôme, Dordogne; *Vouvant; *Tiffauges'''),
('France', 2.5, 43.0, 7.8, 46.2, '''*Belley; *Die=Die (Drôme); Crest=en:Crest, Drôme; *Embrun=en:Embrun, Hautes-Alpes; *Briançon; *Forcalquier; *Castellane; Barcelonnette>1300; *Vence=en:Vence; *Viviers=Viviers (Ardèche); *Aubenas; Privas; *Le Vigan=Le Vigan (Gard); *Tournon-sur-Rhône; *Crémieu; *Saint-Jean-de-Maurienne; *Moûtiers=Moûtiers; Florac; *La Chaise-Dieu; *Nyons; *Vaison-la-Romaine; Les Baux-de-Provence; *Fréjus; *Toulon;
*Riez; *Senez; *Carlat; *Saint-Antoine-l'Abbaye'''),
('France', 2.2, 46.0, 7.3, 48.9, '''*Vézelay; *Semur-en-Auxois; *Tonnerre=Tonnerre (Yonne); *Châtillon-sur-Seine; *Bar-sur-Aube; *Gien; *Paray-le-Monial; *Charolles; *Pontarlier; *Vesoul; *Montbéliard; *Saint-Claude=Saint-Claude (Jura); *Salins-les-Bains; Gray=Gray (Alto Saona); *Chaumont=Chaumont (Alto Marne); Thonon-les-Bains; *Luxeuil-les-Bains; *Toul; *Épinal; *Remiremont; *Saulieu;
*Montbard; *Cîteaux=Abadía de Císter; Clairvaux=Abadía de Claraval'''),
('France', -5.0, 47.2, 0.3, 49.9, '''*Lamballe; Saint-Malo; *Dol-de-Bretagne; *Tréguier; *Saint-Pol-de-Léon; Carhaix=Carhaix-Plouguer; Pontivy; *Josselin=en:Josselin; *Morlaix; *Redon=en:Redon, Ille-et-Vilaine; Châteaubriant; *Ancenis; *La Flèche; *Avranches; *Coutances; *Saint-Lô; *Cherbourg=Cherburgo; *Falaise=Falaise (Calvados); *Argentan; *Mont Saint-Michel=Monte Saint-Michel; *Saint-Brieuc; *Hennebont; *Domfront=Domfront (Orne)'''),
('France', 0.1, 48.1, 5.1, 51.1, '''*Lisieux; *Fécamp; *Eu=Eu (Sena Marítimo); *Gisors; *Vernon=Vernon (Eure); *Pontoise; *Compiègne; *Noyon; *Meaux; *Melun; *Coucy-le-Château-Auffrique; *Boulogne-sur-Mer; *Calais; *Péronne=Péronne (Somme); *Nemours=en:Nemours; Saint-Dizier; *Épernay; *Saint-Denis=Saint-Denis (Sena-Saint Denis); *Mantes-la-Jolie; *Montreuil-sur-Mer; *Thérouanne; *Les Andelys'''),
('Italy', 6.5, 43.7, 10.0, 46.5, '''*Susa=Susa (Italia); *Domodossola; *Bobbio; *Sarzana; *Finale Ligure; *Albenga; *Noli=en:Noli, Italy; Porto Maurizio; *Rapallo; *Sestri Levante; *Novara; *Pinerolo; *Ceva=Ceva (Italia); *Lecco; *Chiavenna'''),
('Italy', 9.5, 44.0, 14.0, 47.1, '''*Pontremoli; *Feltre; *Bressanone; *Merano; *Cividale del Friuli; *Gemona del Friuli; *Aquileia=en:Aquileia; *Grado=Grado (Italia); *Pordenone; *Sacile; Riva del Garda; Arco=Arco (Italia); *Sondrio; *Bormio; *Comacchio; *Adria=Adria (Italia); *Carpi=en:Carpi, Emilia-Romagna; *Fidenza; *Guastalla; *Salò; Mirandola; *Concordia Sagittaria; *Brunico>1300; *Vipiteno; *Nonantola'''),
('Italy', 10.0, 41.0, 14.5, 44.2, '''*Massa Marittima; *Grosseto; *San Miniato; *Colle di Val d'Elsa; *Montalcino; *Chiusi; *Todi; *Narni; *Amelia=Amelia (Italia); *Gualdo Tadino; *Nocera Umbra; *Bolsena; *Sutri; *Nepi; *Civita Castellana; *Tuscania; *Tarquinia; *Palestrina; *Segni; *Subiaco; *Cassino; *Fabriano; *Tolentino; *Recanati; *Fermo; *San Severino Marche; *Amatrice; *Cascia;
*Tagliacozzo; *Celano; *Pitigliano; *Orbetello; *San Leo; *Sansepolcro; *Bagnoregio; *Acquapendente; *Radicofani; *Piombino; *Camaldoli=en:Camaldoli; *Ortona; *Teano; *Sessa Aurunca; *Venafro; *Castel di Sangro'''),
('San Marino', 12.3, 43.8, 12.6, 44.1, '''*San Marino=Ciudad de San Marino'''),
('Italy', 13.9, 37.8, 18.6, 42.1, '''*Larino; *Termoli; *Troia=Troia (Italia); *Bovino=Bovino (Italia); *Canosa di Puglia; *Venosa; *Acerenza; *Tricarico; *Policastro Bussentino=en:Policastro Bussentino; *Crotone; *Gerace; *Squillace; *Santa Severina; *Stilo; *Tropea; *Paola=Paola (Italia); *Lagonegro; *Lipari=en:Lipari; *Sant'Agata de' Goti; *Siponto=en:Siponto; *Castrovillari; *Sorrento; *Ravello; *Capaccio; *Conza della Campania'''),
('Italy', 8.0, 38.8, 9.9, 41.4, '''Tempio Pausania; *Olbia; *Ozieri; *Nuoro; *Ardara=en:Ardara, Sardinia; *Sanluri; Castelsardo'''),
('Malta', 14.1, 35.7, 14.7, 36.2, '''*Mdina; *Rabat (Gozo)=Victoria (Malta)'''),
('Switzerland', 6.0, 45.8, 10.5, 47.9, '''Thun; *Bellinzona; *Locarno; *Saint-Maurice=en:Saint-Maurice, Switzerland; *Zug; Aarau>1300; *Einsiedeln; *Baden=Baden (Suiza); *Payerne; *Martigny=en:Martigny'''),
('Liechtenstein', 9.4, 47.0, 9.7, 47.3, '''Vaduz>1300'''),
('Germany', 7.5, 47.4, 13.9, 50.3, '''*Konstanz=Constanza (Alemania); *Lindau; *Ravensburg; *Passau; *Freising; *Landshut; *Füssen; *Rottweil; *Tübingen=Tubinga; *Villingen-Schwenningen; *Überlingen; *Eichstätt; *Straubing; *Donauwörth; *Rosenheim; *Berchtesgaden; *Burghausen; *Garmisch-Partenkirchen; *Schwäbisch Hall'''),
('Austria', 9.5, 46.3, 17.2, 49.0, '''*Villach; *Friesach; *Judenburg; *Leoben; Hall in Tirol=en:Hall in Tirol; *Lienz; *Feldkirch=en:Feldkirch, Vorarlberg; *Bregenz; *Enns=en:Enns (town); *Sankt Pölten; *Melk; *Bruck an der Mur; *Gurk; *Mariazell; Zwettl; *Hallein; *Kufstein'''),
('Slovenia', 13.3, 45.4, 16.6, 46.9, '''*Ptuj; *Celje; *Kranj; *Piran; *Škofja Loka; Novo Mesto>1400; *Slovenj Gradec'''),
('Hungary', 16.1, 45.7, 22.9, 48.6, '''*Zalavár; *Visegrád=en:Visegrád; *Tihany; *Tata=Tata (Hungría); *Kaposvár; *Sárospatak; *Nagykanizsa'''),
('Romania', 20.2, 43.6, 29.8, 48.3, '''*Curtea de Argeș; *Orăștie; *Sebeș; *Hunedoara; *Făgăraș; *Dej; Baia=Baia (Suceava)>1300; Siret=en:Siret>1300'''),
('Croatia', 13.4, 42.3, 19.5, 46.6, '''*Šibenik; *Trogir; *Dubrovnik; *Omiš; *Makarska; *Knin; *Senj; *Pula=en:Pula; *Poreč; *Krk=Krk (ciudad); *Rab=en:Rab (town); *Hvar=en:Hvar (city); *Korčula=en:Korčula (town); *Sisak; *Nin=Nin (Croacia); *Požega; *Ston; *Vukovar; *Čazma'''),
('Bosnia Herzegovina', 15.7, 42.5, 19.7, 45.3, '''*Trebinje; Bihać; Jajce>1400; *Visoko; Srebrenica>1400; *Foča; *Zenica; *Travnik>1400'''),
('Montenegro', 18.4, 41.8, 20.4, 43.6, '''*Kotor; *Bar=Bar (Montenegro); *Ulcinj; *Budva'''),
('Serbia', 18.8, 42.2, 23.0, 46.2, '''*Novi Pazar; Kruševac>1400; *Kostolac=en:Kostolac; *Vranje; *Čačak; *Kraljevo; *Sremska Mitrovica; *Užice; *Valjevo>1400; *Studenica=Monasterio de Studenica'''),
('North Macedonia', 20.4, 40.8, 23.1, 42.4, '''*Strumica=Strumica; *Štip; *Prilep; *Veles=en:Veles, North Macedonia'''),
('Albania', 19.2, 39.6, 21.1, 42.7, '''*Lezhë; *Elbasan; *Butrinto'''),
('Greece', 19.3, 34.8, 28.3, 41.8, '''*Kastoria; *Veria; *Edessa=en:Edessa, Greece; *Servia=Servia (Grecia); *Drama=Drama (Grecia); *Kavala; *Komotini; *Didymóteicho=en:Didymoteicho; *Thíva=Tebas (Grecia); *Livadeiá=Livadiá; *Lamía=Lamía; *Náfpaktos=Naupacto; Mystrás=Mistrá>1300; *Monemvasía=Monemvasía; *Koróni=en:Koroni; *Kalamáta; *Kyparissía; Andravída=en:Andravida; Kyllíni=en:Kyllini, Elis; *Chania=La Canea;
*Réthymno=Rétino; *Náxos=Naxos (ciudad); *Rhodos=Rodas (ciudad); *Mytilíni=Mitilene; *Spárti=Esparta (ciudad moderna); *Egina=en:Aegina; *Párga=en:Parga; *Karyés=Karyés; *Ierápetra; *Siteía=Sitía; *Lárisa=Larisa; *Kozáni=en:Kozani; *Árta=Arta'''),
('Bulgaria', 22.3, 41.2, 28.7, 44.3, '''*Nesebar; *Sozopol; *Pomorie; *Balchik; *Kavarna; *Melnik=Melnik (Bulgaria); *Kyustendil; *Pernik; *Samokov; *Lom=Lom (Bulgaria); *Vratsa; *Cherven=en:Cherven (fortress); *Asenovgrad; *Rila=Monasterio de Rila; *Karnobat; *Kardzhali'''),
('Turkey', 25.9, 35.9, 31.5, 42.2, '''*Iznik=İznik; *Izmit=İzmit; *Bursa; *Izmir=Esmirna; *Selçuk; *Alaşehir; *Manisa; *Bergama; *Silivri; *Gelibolu=en:Gelibolu; *Denizli; *Milas=en:Milas; *Kütahya; *Eskişehir; *Balıkesir; *Edremit=Edremit (Balıkesir); *Bodrum; *Afyonkarahisar; *Ayvalık; *Enez; *Isparta=Isparta; *Fethiye; *Kırklareli; *Vize'''),
('Turkey', 30.0, 35.8, 41.0, 42.2, '''*Konya; *Ankara; *Sinop=en:Sinop, Turkey; *Amasra=en:Amasra; *Karadeniz Ereğli=en:Karadeniz Ereğli; *Samsun; *Kastamonu; *Sivas; *Kayseri; *Aksaray; *Antalya; *Alanya; *Amasya; *Tokat; *Erzincan; *Malatya; *Antakya=Antioquía; *Tarso=en:Tarsus, Mersin; *Adana; *Kozan; *Edesa (Urfa)=Şanlıurfa; *Niğde; *Karaman; *Silifke; *Çorum; *Anamur=en:Anamur; *Giresun; *Kahramanmaraş; *Akşehir'''),
('Cyprus', 32.0, 34.4, 34.7, 35.8, '''*Famagusta; *Pafos; *Kyrenia=Kyrenia'''),
('Syria', 35.5, 32.2, 38.9, 37.0, '''*Damasco; *Alepo; *Homs; *Hama; *Latakia; *Tartús; *Bosra; *Palmira'''),
('Lebanon', 35.0, 33.0, 36.8, 34.8, '''*Beirut; *Trípoli=Trípoli (Líbano); *Tiro; *Sidón; *Baalbek; *Biblos'''),
('Israel', 34.2, 30.5, 35.9, 33.4, '''*Jerusalén; *Jaffa; *Ascalón=Ascalón; *Nablus; *Nazaret; *Tiberíades; *Safed; *Belén; *Hebrón; *Gaza=Gaza (ciudad); *Cesarea=Cesarea Marítima; *Haifa'''),
('Jordan', 35.3, 30.0, 36.9, 32.8, '''*Ammán; Kerak=Al Karak; *Ajlun'''),
('Egypt', 27.0, 30.0, 34.3, 31.7, '''*Alejandría; *El Cairo; *Damieta; *Rosetta=Rosetta (Egipto); *Tanta; *Bilbeis=en:Bilbeis; Mansura=Mansura'''),
('Libya', 11.0, 30.0, 25.2, 33.2, '''*Trípoli; *Bengasi; *Derna=en:Derna, Libya; *Misurata; *Barca=en:Marj'''),
('Tunisia', 7.5, 33.0, 11.7, 37.5, '''*Túnez=Túnez (ciudad); *Kairuán; *Mahdía; *Susa=Susa (Túnez); *Sfax; *Gabes=Gabès; *Bizerta; *Monastir=Monastir (Túnez); *Béja; *El Kef; *Gafsa; *Tabarka'''),
('Algeria', -2.3, 34.0, 8.7, 37.2, '''*Argel; *Bugía; *Constantina=Constantina (Argelia); *Annaba; *Tremecén; *Orán; *Ténès; *Médéa; *Miliana; *Sétif; *Honaine; *Mostaganem; *Tiaret; *Dellys; *Jijel'''),
('Morocco', -10.5, 30.3, -1.0, 36.0, '''*Tánger; Tetuán>1400; *Fez; *Mequinez; *Salé; Rabat; Marrakech; *Arcila; *Alcazarquivir; *Larache; *Uchda; *Taza=en:Taza; *Safí; *Azemmour; *Sefrú; *Alcazarseguir; *Aghmat=en:Aghmat'''),
('Spain', -5.5, 35.2, -2.8, 35.95, '''*Ceuta; *Melilla'''),
('United Kingdom', -6.5, 49.8, 1.8, 52.0, '''*Salisbury; *Wells=en:Wells, Somerset; *Glastonbury; *Rochester=Rochester (Kent); *Dover=en:Dover; *Lewes; *Hastings; *Shaftesbury; *Barnstaple; *Totnes; *Bath; *Wallingford; *Windsor=en:Windsor, Berkshire; *Truro; *Launceston=Launceston (Cornualles); *Guildford; *Sherborne'''),
]

# Buringh: nombre de su tabla -> nombre en el mapa, otros nombres. «» = no poner.
NOMBRES = {
 'Gentilly': ('', ''), 'Darnetal': ('', ''),   # arrabales de París y de Ruan
 'Bacau': ('Bacău', ''), 'Bekes': ('Békés', ''), 'Bekescsaba': ('Békéscsaba', ''), 'Belogorosk': ('Bilohirsk', ''), 'Bethune': ('Béthune', ''), 'Brezova': ('Brezová', ''),
 'Bukarest': ('București', 'Bucarest'), 'Buzau': ('Buzău', ''), 'Cegled': ('Cegléd', ''), 'Chalon-sur-Saone': ('Chalon-sur-Saône', ''), 'Citta di Castello': ('Città di Castello', ''),
 'Compiegne': ('Compiègne', ''), 'Conde sur Noireau': ('Condé-sur-Noireau', ''), 'Csongrad': ('Csongrád', ''), 'Dinkelsbuehl': ('Dinkelsbühl', ''),
 'Eichstaett': ('Eichstätt', ''), 'Epernay': ('Épernay', ''), 'Epinal': ('Épinal', ''), 'Evreux': ('Évreux', ''), 'Fecamp': ('Fécamp', ''), 'Goeppingen': ('Göppingen', ''),
 'Gyoengyoes': ('Gyöngyös', ''), 'Hodmezoevasarhely': ('Hódmezővásárhely', ''), 'Jaszarokzallas': ('Jászárokszállás', ''), 'Jaszbereny': ('Jászberény', ''), 'Kecskemet': ('Kecskemét', ''),
 'Kiskunfelegyhaza': ('Kiskunfélegyháza', ''), 'Koenigswinter': ('Königswinter', ''), 'Montbeliard': ('Montbéliard', ''), 'Nagykoeroes': ('Nagykőrös', ''), 'Panczova': ('Pančevo', ''),
 'Piatra Neamt': ('Piatra Neamț', ''), 'Pont Audemer': ('Pont-Audemer', ''), 'Salins les Bains': ('Salins-les-Bains', ''), 'Schwaebisch Gmuend': ('Schwäbisch Gmünd', ''),
 'Schwaebisch Hall': ('Schwäbisch Hall', ''), 'Schwytz': ('Schwyz', ''), 'Semur en Auxois': ('Semur-en-Auxois', ''), 'St Amand les Eaux': ('Saint-Amand-les-Eaux', ''),
 'St Brieuc': ('Saint-Brieuc', ''), 'St Dizier': ('Saint-Dizier', ''), 'St Germain': ('Saint-Germain-en-Laye', ''), 'St Lo': ('Saint-Lô', ''), 'St Malo': ('Saint-Malo', ''),
 'St Mihiel': ('Saint-Mihiel', ''), 'St Pol': ('Saint-Pol', ''), 'Szalonta': ('Salonta', ''), 'Tuebingen': ('Tübingen', 'Tubinga'), 'Vitry le Francois': ('Vitry-le-François', ''),
 'Zitomir': ('Zhytomyr', ''), 'la Chaux de Fonds': ('La Chaux-de-Fonds', ''), 'la Fleche': ('La Flèche', ''), 'laigle': ("L'Aigle", ''), "les Sables d' Olonne": ("Les Sables-d'Olonne", ''),
 'Konstanz': ('Konstanz', 'Constanza'), 'Feodosija': ('', ''), 'Cherbourg': ('Cherbourg', 'Cherburgo'), 'Salisbury': ('Salisbury', 'Sarum'), 'Canterbury': ('Canterbury', 'Cantórbery'),
 'Toulon': ('Toulon', 'Tolón'), 'Dresden': ('Dresden', 'Dresde'), 'Mons': ('Mons', 'Bergen'), 'Tournai': ('Tournai', 'Tornay'), 'Dunkerque': ('Dunkerque', 'Dunquerque'),
 'Koeln': ('Köln', 'Colonia'), 'Muenster': ('Münster', ''), 'Nuernberg': ('Nürnberg', 'Núremberg'), 'Wuerzburg': ('Würzburg', 'Wurzburgo'), 'Goettingen': ('Göttingen', 'Gotinga'),
 'Noerdlingen': ('Nördlingen', ''), 'Dueren': ('Düren', ''), 'Saarbruecken': ('Saarbrücken', ''), 'Goerlitz': ('Görlitz', ''), 'Zuerich': ('Zürich', 'Zúrich'), 'Basel': ('Basel', 'Basilea'), 'Liege': ('Liège', 'Lieja'),
 'Regensburg': ('Regensburg', 'Ratisbona'), 'Aachen': ('Aachen', 'Aquisgrán'), 'Trier': ('Trier', 'Tréveris'), 'Mainz': ('Mainz', 'Maguncia'), 'Speyer': ('Speyer', 'Espira'), 'Freiburg': ('Freiburg', 'Friburgo de Brisgovia'),
 'Gent': ('Gent', 'Gante'), 'Brugge': ('Brugge', 'Brujas'), 'Bruxelles': ('Bruxelles', 'Bruselas'), 'Leuven': ('Leuven', 'Lovaina'), 'Antwerpen': ('Antwerpen', 'Amberes'), 'Ieper': ('Ieper', 'Ypres'), 'Mechelen': ('Mechelen', 'Malinas'),
 'Paris': ('Paris', 'París'), 'Rouen': ('Rouen', 'Ruan'), 'Strasbourg': ('Strasbourg', 'Estrasburgo'), 'St Omer': ('Saint-Omer', ''), 'Besancon': ('Besançon', ''), 'St Quentin': ('Saint-Quentin', ''), 'Selestat': ('Sélestat', ''), 'Alencon': ('Alençon', ''),
 'Perpignan': ('Perpignan', 'Perpiñán'), 'Bar-le-duc': ('Bar-le-Duc', ''), 'London': ('London', 'Londres'), 'Praha': ('Praha', 'Praga'), 'Kutna Hora': ('Kutná Hora', ''), 'Plzen': ('Plzeň', 'Pilsen'), 'Krakow': ('Kraków', 'Cracovia'), 'Wroclaw': ('Wrocław', 'Breslavia'),
 'Kiev': ('Kyiv', 'Kiev'), 'Cernigov': ('Chernihiv', 'Chernígov'), 'Lvov': ('Lviv', 'Leópolis'), 'Belgorod': ('', ''), 'Belgorod-Dnestrovskij': ('Cetatea Albă', 'Maurocastro, Moncastro, Bilhorod-Dnistrovskyi'), 'Sudak': ('Sudak', 'Soldaia, Sugdea'),
 'Evapatorija': ('Yevpatoria', 'Kerkinitis'), 'Khios': ('Chios', 'Quíos'), 'Kosice': ('Košice', ''), 'Presov': ('Prešov', ''), 'Tirgoviste': ('Târgoviște', ''), 'Campulung': ('Câmpulung', ''), 'Iasa': ('Iași', ''), 'Galati': ('Galați', ''),
 'Oradea': ('Oradea', 'Nagyvárad'), 's Hertogenbosch': ("'s-Hertogenbosch", 'Bolduque'), 'Maastricht': ('Maastricht', 'Mastrique'), 'Delft': ('Delft', ''), 'Ceske Budejovice': ('České Budějovice', ''), 'St Gallen': ('St. Gallen', 'San Galo'), 'St-Truiden': ('Sint-Truiden', ''),
 'Motril': ('Motril', ''), 'Adra': ('Adra', ''), 'Luxemburg': ('Luxembourg', 'Luxemburgo'), 'Nijmegen': ('Nijmegen', 'Nimega'), 'Kremnica': ('Kremnica', ''), 'Ceske Tesin': ('Český Těšín', ''), 'Usti Nad Labem': ('Ústí nad Labem', ''),
 'Banska Stiavnica': ('Banská Štiavnica', ''), 'Banska Bystrica': ('Banská Bystrica', ''), 'Levoca': ('Levoča', ''), 'Prostejov': ('Prostějov', ''), 'Glogow': ('Głogów', ''), 'Gibraltar': ('', ''), 'Kaffa': ('', ''), 'Tirgu Jiu': ('Târgu Jiu', ''),
}
PAIS = {'UK': 'United Kingdom', 'Czech rep.': 'Czechia', 'Romenia': 'Romania'}
# posiciones que la tabla trae mal (comprobadas con Wikipedia)
POSICION = {'Aachen': [6.0839, 50.7753], 'Bristol': [-2.5975, 51.4536], 'Chalon-sur-Saone': [4.8528, 46.7806], 'Cheb': [12.3706, 50.0794], 'Campulung': [25.0464, 45.2678],
            'Frankenthal': [8.35, 49.5333], 'Novi Sad': [19.8425, 45.2542], 'Perpignan': [2.8956, 42.6986], 'Piatra Neamt': [26.3708, 46.9275], 'Semur en Auxois': [4.3336, 47.4914]}


def baja(u, intentos=6):
    for k in range(intentos):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read()
        except Exception as e:
            if k == intentos - 1:
                raise
            espera = (getattr(e, 'headers', None) or {}).get('Retry-After', '')
            time.sleep(int(espera) + 1 if espera.isdigit() else 10 * (k + 1))


def hav(a, b):
    r = math.pi / 180
    h = math.sin((b[1] - a[1]) * r / 2) ** 2 + math.cos(a[1] * r) * math.cos(b[1] * r) * math.sin((b[0] - a[0]) * r / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def coordenadas(titulos, lengua='es'):
    """Título de Wikipedia -> [lon, lat] (sigue redirecciones)."""
    out = {}
    for i in range(0, len(titulos), 40):
        lote, cont = titulos[i:i + 40], {}
        pares = {}
        while True:
            q = {'action': 'query', 'format': 'json', 'formatversion': '2', 'redirects': '1', 'prop': 'coordinates', 'colimit': 'max', 'titles': '|'.join(lote), **cont}
            j = json.loads(baja(f'https://{lengua}.wikipedia.org/w/api.php?' + urllib.parse.urlencode(q)))
            for c in ('normalized', 'redirects'):
                for r in j['query'].get(c, []):
                    pares[r['from']] = r['to']
            for p in j['query']['pages']:
                if p.get('coordinates'):
                    c = p['coordinates'][0]
                    out[p['title']] = [round(c['lon'], 4), round(c['lat'], 4)]
            if 'continue' not in j:
                break
            cont = j['continue']
        for t in lote:
            f = t
            while f in pares:
                f = pares[f]
            if f in out:
                out[t] = out[f]
        time.sleep(2)
    return out


def buringh(mapa, caminos):
    u = 'https://raw.githubusercontent.com/Confoederatio/Stadester/HEAD/' + urllib.parse.quote('input/buringh/European urban population, 700 - 2000.txt')
    f = lambda s: float(s.replace(',', '.'))
    C = {}
    for l in baja(u).decode('utf-16').splitlines()[1:]:
        p = l.split('@')
        try:
            k, h = (p[0], p[3], f(p[5]), f(p[6])), f(p[9] or '0')
        except (IndexError, ValueError):
            continue
        if p[8] in ANOS:
            C.setdefault(k, {})[p[8]] = (h, ': '.join(x for x in (p[11] if len(p) > 11 else '', p[10]) if x))
    res = []
    for (n, c, la, lo), h in C.items():
        pos = POSICION.get(n, [round(lo, 4), round(la, 4)])
        if not (-11 <= pos[0] <= 41 and 30 <= pos[1] <= 52) or c == 'Russia':
            continue
        nombre, otros = NOMBRES.get(n, (n, ''))
        if not nombre or min(hav(pos, t['p']) for t in mapa) < 8:
            continue
        m = max([v[0] for v in h.values()] or [0])
        d = min(hav(pos, q) for q in caminos)
        if m < (1 if d < 100 else 3):
            continue
        res.append({'n': nombre, 'c': PAIS.get(c, c), 'p': pos, 'a': [x.strip() for x in otros.split(',') if x.strip()],
                    'h': {y: v[0] for y, v in h.items() if v[0] > 0}, 's': {y: v[1][:160] for y, v in h.items() if v[0] > 0 and v[1]}})
    return res


def main():
    R = json.load(open(os.path.join(RAIZ, 'roads.json'), encoding='utf8'))
    bur = buringh(R['t'], R['n'])
    ya = [(t['n'], t['p']) for t in R['t']] + [('puerto ' + p['n'], p['p']) for p in R['ports']] + [(t['n'], t['p']) for t in bur]
    filas = []
    for c, x0, y0, x1, y1, txt in LISTA:
        for v in re.split(r';', txt.replace('\n', ' ')):
            v = v.strip()
            mil = v.startswith('*')
            v = v.lstrip('*')
            v, _, desde = v.partition('>')
            n, _, tit = v.partition('=')
            filas.append((c, (x0, y0, x1, y1), n.strip(), (tit or n).strip(), '1000' if mil else desde or '1200'))
    tits = sorted({f[3] for f in filas})
    XY = coordenadas([t for t in tits if not t.startswith('en:')])
    XY.update({'en:' + k: v for k, v in coordenadas([t[3:] for t in tits if t.startswith('en:')], 'en').items()})
    mano, faltan, fuera, rep = [], [], [], []
    for c, (x0, y0, x1, y1), n, tit, desde in filas:
        p = XY.get(tit)
        if not p:
            faltan.append(tit); continue
        if not (x0 <= p[0] <= x1 and y0 <= p[1] <= y1):
            fuera.append((tit, p, c)); continue
        d, cual = min((hav(p, q), m) for m, q in ya)
        if d < CERCA:
            rep.append((n, cual)); continue
        e = {'n': n, 'c': c, 'p': p, 'a': [], 'y': [y for y in ANOS if y >= desde]} if desde != '1000' else {'n': n, 'c': c, 'p': p, 'a': [], 'y': ANOS}
        mano.append(e); ya.append((n, p))
    print('Buringh', len(bur), '· a mano', len(mano))
    print('SIN ARTÍCULO O SIN POSICIÓN:', '; '.join(faltan))
    print('FUERA DE SU REGIÓN:', fuera)
    print('YA ESTABAN:', rep)
    with open(os.path.join(RAIZ, 'villas.json'), 'w', encoding='utf8', newline='\n') as f:
        json.dump({'t': sorted(bur, key=lambda t: t['n']) + sorted(mano, key=lambda t: t['n'])}, f, ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
