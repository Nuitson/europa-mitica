# -*- coding: utf-8 -*-
"""Genera viaje/castillos.json (castillos de hacia 1220 para el mapa de alianzas) y viaje/alianzas.json (sitio de las alianzas de los libros
que no están en viaje/iberia.json). Las posiciones salen de Wikipedia; las alianzas sin sitio exacto en su libro llevan «a»: 1 (aproximado).

Uso: python herramientas/castillos_viaje.py   (misma forma de escribir la lista que en villas_viaje.py)
"""
import json, os, re, sys
import villas_viaje as V

CASTILLOS = [
('Spain', -9.5, 35.8, 4.5, 43.9, '''*Loarre=Castillo de Loarre; *Montearagón=Castillo de Montearagón; *Monzón=Castillo de Monzón; *Peracense=Castillo de Peracense; *Alcañiz=Castillo de Alcañiz; *Cardona=Castillo de Cardona; Miravet=Castillo de Miravet;
*Siurana=Siurana (Tarragona); *Peñíscola=Castillo de Peñíscola; *Xàtiva=Castillo de Játiva; *Sagunto=Castillo de Sagunto; *Morella=Castillo de Morella; *Santa Bárbara=Castillo de Santa Bárbara (Alicante); *Biar=Castillo de Biar; *Villena=Castillo de la Atalaya (Villena); *Sax=Castillo de Sax;
*Chinchilla=Castillo de Chinchilla; *Lorca=Castillo de Lorca; *Monteagudo=Castillo de Monteagudo (Murcia); *Alcazaba de Almería; *Alcazaba de Málaga; *Gibralfaro=Castillo de Gibralfaro>1400; *Alcazaba de Antequera; *Baños de la Encina=Castillo de Burgalimar; *La Mota=Fortaleza de la Mota; *Jaén=Castillo de Santa Catalina (Jaén); *Almodóvar=Castillo de Almodóvar del Río;
*Alcalá de Guadaíra=Castillo de Alcalá de Guadaíra; *Tarifa=Castillo de Guzmán el Bueno; *Alcazaba de Badajoz; *Trujillo=Castillo de Trujillo; *Monfragüe=Castillo de Monfragüe; *Calatrava la Vieja; Calatrava la Nueva=Castillo de Calatrava la Nueva; Salvatierra=Castillo de Salvatierra; *Consuegra=Castillo de Consuegra; *Almonacid=Castillo de Almonacid; *San Servando=Castillo de San Servando;
*Zorita=Castillo de Zorita de los Canes; *Alarcón=Castillo de Alarcón; *Atienza=Castillo de Atienza; *Gormaz=Castillo de Gormaz; *Berlanga=Castillo de Berlanga de Duero; *Molina=Castillo de Molina de Aragón; *Sigüenza=Castillo de Sigüenza; *Peñafiel=Castillo de Peñafiel; *Cuéllar=Castillo de Cuéllar; *Burgos=Castillo de Burgos; *Frías=Castillo de Frías;
*Castrojeriz=Castillo de Castrojeriz; *Clavijo=Castillo de Clavijo; Ponferrada=Castillo de Ponferrada; *Cornatel=Castillo de Cornatel; *Zamora=Castillo de Zamora; *Gauzón=Castillo de Gauzón; *Monterreal=Castillo de Monterreal; *Javier=Castillo de Javier; *Monjardín=Castillo de Monjardín; *Tudején=Castillo de Tudején; *Uncastillo=Castillo de Uncastillo; *Sádaba=Castillo de Sádaba;
*Abizanda; *Muro de Roda; *Samitier; *Alquézar=Colegiata de Santa María la Mayor (Alquézar); *Mur=Castillo de Mur; *Gormaz; *Calatayud=Castillo de Ayud; *Mesones=Castillo de Mesones de Isuela>1400; *Albarracín=Castillo de Albarracín; *Segura de la Sierra=Castillo de Segura de la Sierra; *Yeste=Castillo de Yeste; *Montizón=Castillo de Montizón; *Alcántara=Castillo de Alcántara; *Magacela=Castillo de Magacela; *Medellín=Castillo de Medellín; *Cortegana=Castillo de Cortegana>1300; *Vélez-Blanco=Castillo de Vélez-Blanco; *Balaguer=Castell Formós; *Lleida=Castillo de la Zuda (Lérida)'''),
('Portugal', -9.6, 36.9, -6.1, 42.2, '''*São Jorge=Castillo de San Jorge; *Guimarães=Castillo de Guimarães; *Tomar=Convento de Cristo; *Almourol=Castillo de Almourol; *Leiria=Castillo de Leiría; *Óbidos=Castillo de Óbidos; *Sintra=Castillo de los Moros; *Palmela=Castillo de Palmela; *Silves=Castillo de Silves; *Mértola=Castillo de Mértola; *Marvão=en:Castle of Marvão; *Pombal=en:Castle of Pombal;
*Monsanto=en:Castle of Monsanto; *Lanhoso=en:Castle of Lanhoso; *Feira=Castillo de Santa Maria da Feira; *Trancoso=en:Castle of Trancoso; *Alcácer do Sal=en:Castle of Alcácer do Sal; *Lamego=en:Castle of Lamego; *Montemor-o-Velho=en:Castle of Montemor-o-Velho; *Bragança=en:Castle of Bragança; *Elvas=en:Castle of Elvas; *Sabugal=en:Castle of Sabugal>1300'''),
('France', -5.0, 42.3, 8.0, 51.0, '''*Carcassonne=en:Cité de Carcassonne; *Montségur=en:Château de Montségur; *Peyrepertuse=en:Château de Peyrepertuse; *Quéribus=en:Château de Quéribus; *Puilaurens=en:Château de Puilaurens; *Lastours=en:Châteaux de Lastours; *Foix=en:Château de Foix; *Termes=en:Château de Termes; *Aguilar=en:Château d'Aguilar; *Puivert=en:Château de Puivert; *Minerve=en:Minerve, Hérault;
*Najac=en:Château de Najac; *Beynac=en:Château de Beynac; *Castelnaud=en:Château de Castelnaud-la-Chapelle; *Chinon=en:Château de Chinon; *Loches=en:Château de Loches; *Angers=en:Château d'Angers; *Gaillard=en:Château Gaillard; *Falaise=en:Château de Falaise; *Caen=en:Château de Caen; *Gisors=en:Château de Gisors; *Vincennes=en:Château de Vincennes; *Coucy=en:Château de Coucy; *Provins=en:Tour César; *Fougères=en:Château de Fougères; *Vitré=en:Château de Vitré;
*Les Baux=en:Château des Baux; *Crussol=en:Château de Crussol; *Montfort=en:Château de Montfort; *Haut-Koenigsbourg=en:Château du Haut-Kœnigsbourg; *Lourdes=en:Château fort de Lourdes; *Mauléon=en:Château fort de Mauléon; *Murol=en:Château de Murol; *Tournoël=en:Château de Tournoël; *Polignac=en:Château de Polignac; *Crest=en:Tour de Crest'''),
('Italy', 6.6, 36.6, 18.6, 47.1, '''*Canossa=en:Canossa Castle; *Castel Sant'Angelo; *Castel dell'Ovo=en:Castel dell'Ovo; *Melfi=en:Melfi Castle; *Bari=en:Castello Normanno-Svevo (Bari); Castel del Monte=en:Castel del Monte, Apulia>1300; *San Leo=en:San Leo, Marche; *Rocca Calascio=en:Rocca Calascio; *Fénis=en:Fénis Castle; *Bard=en:Bard, Aosta Valley; *Sacra di San Michele=en:Sacra di San Michele; *Soave=en:Soave Castle; *Gorizia=en:Gorizia Castle;
*Tirol=en:Tyrol Castle; *Erice=en:Castle of Venus (Erice); *Caccamo=en:Castello di Caccamo; *Enna=en:Castello di Lombardia; *Lucera=en:Lucera Castle>1300; *Lagopesole=en:Lagopesole Castle; *Radicofani=en:Radicofani'''),
('Germany', 6.0, 47.3, 15.1, 52.0, '''*Trifels=en:Trifels Castle; *Wartburg=en:Wartburg; *Hohenzollern=en:Hohenzollern Castle; *Hohenstaufen=en:Hohenstaufen Castle; *Nürnberg=en:Nuremberg Castle; *Eltz=en:Eltz Castle; *Marksburg=en:Marksburg; *Hohentwiel=en:Hohentwiel; *Burghausen=en:Burghausen Castle; *Meersburg=en:Meersburg Castle; *Cochem=en:Cochem Castle; *Falkenstein=en:Falkenstein Castle (Harz)'''),
('Austria', 9.5, 46.3, 17.2, 49.0, '''*Hohensalzburg=en:Hohensalzburg Fortress; *Hochosterwitz=en:Hochosterwitz Castle; *Dürnstein=en:Dürnstein Castle; *Aggstein=en:Burgruine Aggstein; *Kufstein=en:Kufstein Fortress; *Riegersburg=en:Riegersburg Castle'''),
('Switzerland', 6.0, 45.8, 10.5, 47.9, '''*Chillon=en:Chillon Castle; *Habsburg=en:Habsburg Castle; *Lenzburg=en:Lenzburg Castle; *Bellinzona=en:Castelgrande (castle)'''),
('Czechia', 12.0, 48.5, 18.9, 51.1, '''*Loket=en:Loket Castle; *Křivoklát=en:Křivoklát Castle; *Praha=en:Prague Castle; *Znojmo=en:Znojmo Castle'''),
('Hungary', 16.0, 45.7, 22.9, 48.6, '''*Esztergom=en:Esztergom Castle; *Visegrád=en:Visegrád; *Sümeg=en:Castle of Sümeg>1300; *Füzér=en:Castle of Füzér; *Boldogkő=en:Castle of Boldogkő>1300'''),
('Slovakia', 16.8, 47.7, 22.6, 49.7, '''*Spiš=en:Spiš Castle; *Devín=en:Devín Castle; *Trenčín=en:Trenčín Castle; *Orava=en:Orava Castle>1300'''),
('Slovenia', 13.3, 45.4, 16.6, 46.9, '''*Bled=en:Bled Castle; *Ljubljana=en:Ljubljana Castle; *Predjama=en:Predjama Castle>1300'''),
('Croatia', 13.4, 42.3, 19.5, 46.6, '''*Klis=en:Klis Fortress; *Knin=en:Knin Fortress; *Medvedgrad=en:Medvedgrad>1300'''),
('Serbia', 18.8, 42.2, 23.0, 46.2, '''*Ras=en:Stari Ras; *Maglič=en:Maglič>1300; *Belgrado=en:Belgrade Fortress'''),
('Romania', 20.2, 43.6, 29.8, 48.3, '''*Hunedoara=en:Corvin Castle>1400; *Deva=en:Deva Fortress>1300; Cetatea Poenari=en:Poenari Castle; Rupea=en:Rupea Citadel>1400; Râșnov=en:Râșnov Citadel'''),
('Greece', 19.3, 34.8, 28.3, 41.8, '''*Acrocorinto=en:Acrocorinth; *Argos=en:Larisa (Argos); *Palamidi=en:Acronauplia; *Chlemoutsi=en:Chlemoutsi>1300; *Monemvasía=en:Monemvasia; *Platamon=en:Platamon Castle; *Karytaina=en:Karytaina>1300; *Methoni=en:Methoni Castle; *Ioannina=en:Ioannina Castle; *Angelokastro=en:Angelokastro (Corfu)'''),
('Bulgaria', 22.3, 41.2, 28.7, 44.3, '''*Tsarevets=en:Tsarevets (fortress); *Baba Vida=en:Baba Vida; *Asen=en:Asen's Fortress; *Belogradchik=en:Belogradchik Fortress; *Cherven=en:Cherven (fortress); *Kaliakra=en:Kaliakra'''),
('Turkey', 25.9, 35.9, 41.0, 42.2, '''*Ankara=en:Ankara Castle; *Alanya=en:Alanya Castle; *Korykos=en:Corycus; *Anamur=en:Mamure Castle; *Yılankale=en:Yılankale; *Anazarbo=en:Anazarbus; *Sis=en:Kozan Castle; *Baghras=en:Bagras; *Rumkale=en:Rumkale'''),
('Syria', 35.5, 32.2, 38.9, 37.0, '''*Crac de los Caballeros=en:Krak des Chevaliers; *Margat=en:Margat; *Saone=en:Citadel of Salah Ed-Din; *Alepo=en:Citadel of Aleppo; *Masyaf=en:Masyaf Castle; *Chastel Blanc=en:Chastel Blanc; *Shaizar=en:Shaizar'''),
('Israel', 34.2, 30.5, 36.9, 34.5, '''*Montfort=en:Montfort Castle>1300; *Belvoir=en:Belvoir Castle (Israel); *Atlit=en:Château Pèlerin; *Beaufort=en:Beaufort Castle, Lebanon; *Kerak=en:Kerak Castle; *Montreal=en:Montreal (castle); *Ajlun=en:Ajloun Castle; *Nimrod=en:Nimrod Fortress'''),
('Cyprus', 32.0, 34.4, 34.7, 35.8, '''*Kyrenia=en:Kyrenia Castle; *San Hilarión=en:Saint Hilarion Castle; *Kolossi=en:Kolossi Castle; *Buffavento=en:Buffavento Castle'''),
('United Kingdom', -6.5, 49.8, 1.8, 52.0, '''*Londres=en:Tower of London; *Windsor=en:Windsor Castle; *Dover=en:Dover Castle; *Corfe=en:Corfe Castle; *Rochester=en:Rochester Castle; *Chepstow=en:Chepstow Castle; *Bodmin=en:Restormel Castle; *Arundel=en:Arundel Castle; *Cardiff=en:Cardiff Castle; *Pembroke=en:Pembroke Castle; *Berkeley=en:Berkeley Castle; *Old Sarum=en:Old Sarum'''),
('Belgium', 2.5, 49.4, 7.2, 51.6, '''*Gravensteen=en:Gravensteen; *Bouillon=en:Bouillon Castle; *La Roche=en:La Roche-en-Ardenne Castle'''),
]

# los que no tienen posición en su artículo, a mano
MANO = {
 'en:Château de Peyrepertuse': [2.557, 42.871], 'en:Château Gaillard': [1.403, 49.238], 'en:Château de Falaise': [-0.204, 48.893], 'en:Château de Gisors': [1.773, 49.280], 'en:Tour César': [3.289, 48.560], 'en:Château de Fougères': [-1.209, 48.353],
 'en:Château de Loches': [0.997, 47.126], 'en:Château de Polignac': [3.860, 45.071], 'en:Melfi Castle': [15.654, 40.997], 'en:San Leo, Marche': [12.343, 43.896], 'en:Rocca Calascio': [13.689, 42.329], 'en:Fénis Castle': [7.488, 45.737], 'en:Soave Castle': [11.248, 45.425],
 'en:Castle of Venus (Erice)': [12.591, 38.035], 'en:Lucera Castle': [15.324, 41.509], 'en:Hohenstaufen Castle': [9.716, 48.743], 'en:Castle of Füzér': [21.455, 48.543], 'en:Knin Fortress': [16.192, 44.035], 'en:Citadel of Aleppo': [37.162, 36.199], 'en:Montreal (castle)': [35.562, 30.531],
 'en:Nimrod Fortress': [35.715, 33.253], 'en:Saint Hilarion Castle': [33.281, 35.312], 'en:Gravensteen': [3.720, 51.057], 'Castillo de San Jorge': [-9.134, 38.714], 'Castillo de los Moros': [-9.389, 38.793], 'Castillo de Morella': [-0.099, 40.620], 'Castillo de la Atalaya (Villena)': [-0.861, 38.632],
 'Castillo de Monteagudo (Murcia)': [-1.083, 38.021], 'Castillo de Guzmán el Bueno': [-5.603, 36.011], 'Castillo de Salvatierra': [-3.830, 38.780], 'Castillo de Castrojeriz': [-4.139, 42.292], 'Castillo de la Zuda (Lérida)': [0.626, 41.617], 'Castell Formós': [0.804, 41.791],
}

# alianza del libro -> (país, lon, lat, aproximada). Las que no tienen sitio (ambulantes, en regiones sin lugar) no están.
ALIANZAS = {
 'l-l-fudarus': ('France', -5.10, 48.46, 1), 'l-l-exspectatio': ('France', -3.90, 48.40, 1), 'l-l-montverte': ('France', 0.20, 48.95, 1), 'l-l-oleron': ('France', -1.25, 45.92, 1),
 'l-l-nidi': ('France', 0.48, 44.85, 1), 'l-l-eboris': ('France', 2.345, 48.85, 0), 'l-l-conventio-florum': ('Belgium', 3.66, 51.02, 1), 'l-l-spiders-palace': ('Netherlands', 3.95, 51.55, 1),
 'l-l-requies-aeterna': ('France', 2.91, 49.76, 0), 'l-l-cunfin': ('France', 4.66, 48.05, 0), 'l-l-atramentum-renatus': ('France', 4.5, 47.1, 1), 'l-l-confluensis': ('France', -1.25, 49.32, 1), 'l-l-dragons-rest': ('France', 0.95, 49.47, 1),
 'gotf-triamore': ('Belgium', 5.0, 50.4, 1), 'gotf-durenmar': ('Germany', 8.25, 48.5, 1), 'gotf-dankmar': ('Germany', 7.95, 47.95, 1), 'gotf-irencillia': ('Germany', 12.6, 49.6, 1), 'gotf-fengheld': ('Germany', 11.02, 51.74, 1), 'gotf-roznov': ('Czechia', 18.25, 49.49, 1),
 'tse-epidauros': ('Greece', 23.08, 37.60, 0), 'tse-erebos': ('Greece', 21.95, 40.0, 1), 'tse-gigas': ('Bulgaria', 23.0, 42.45, 1), 'tse-hedyosmos': ('Greece', 21.6, 37.5, 1), 'tse-oikos-tou-eleous': ('Greece', 22.95, 40.64, 0),
 'tse-aegaea': ('Greece', 24.9, 38.2, 1), 'tse-ingasia': ('Greece', 25.2, 39.9, 1), 'tse-polyaigos': ('Greece', 24.64, 36.77, 0), 'tse-michaels-tabula': ('Turkey', 28.96, 41.01, 0), 'tse-xylinites': ('Turkey', 28.94, 41.02, 0),
 'tse-the-covenant-of-alexandria': ('Turkey', 27.17, 38.42, 1), 'tse-moeros-garden': ('Turkey', 29.72, 40.43, 0),
 'atd-coeris': ('Romania', 24.1, 47.75, 1), 'atd-laniena': ('Hungary', 20.50, 48.47, 0), 'atd-evredika': ('Bulgaria', 24.57, 41.64, 1), 'atd-seuthopolis': ('Bulgaria', 25.33, 42.72, 1), 'atd-tablinum': ('Romania', 29.3, 45.0, 1),
 'atd-histria': ('Croatia', 14.4, 44.95, 1), 'atd-lycaneon': ('Romania', 23.1, 46.3, 1), 'atd-scholomance': ('Romania', 24.6, 45.6, 1),
 'toh-r-literatus': ('Italy', 11.343, 44.494, 0), 'toh-r-magvillus': ('Italy', 16.5, 39.2, 1), 'toh-r-rellantali': ('Italy', 8.27, 41.06, 1), 'toh-r-verdi': ('Italy', 9.1, 40.1, 1), 'toh-r-luctatio': ('Italy', 9.1, 45.4, 1),
 'toh-r-postestas': ('Italy', 14.5, 42.2, 1), 'toh-r-sansaron': ('Tunisia', 9.0, 34.5, 1), 'toh-r-feritel': ('Italy', 8.93, 44.41, 0), 'toh-r-harco': ('Italy', 8.8042, 44.4653, 0),
 'f-f-tolosa-paratge': ('France', 1.444, 43.604, 0), 'f-f-ostal-des-exiles': ('France', 2.744, 42.890, 0), 'f-f-castra-solis': ('France', -0.25, 44.67, 1), 'f-f-bellaquin': ('Andorra', 1.533, 42.556, 0), 'f-f-aedes-mercurii': ('France', -0.437, 42.843, 0),
 'f-f-miniata-sophia': ('France', 1.593, 42.820, 0), 'f-f-stella-durus': ('France', 2.99, 43.18, 1), 'f-f-ara-maxima-nova': ('France', 2.87, 42.67, 1), 'f-f-coenobium-rhodanien': ('France', 4.80, 43.955, 0), 'f-f-val-negra': ('Spain', 0.03, 42.66, 1),
 'f-f-fraxinetum-redux': ('France', 6.50, 43.27, 1), 'f-f-tres-band': ('France', -0.21, 44.40, 1),
}


def main():
    filas, ok, faltan, fuera, ya = [], [], [], [], set()
    for c, x0, y0, x1, y1, txt in CASTILLOS:
        for v in re.split(';', txt.replace('\n', ' ')):
            v = v.strip()
            mil = v.startswith('*')
            v, _, desde = v.lstrip('*').partition('>')
            n, _, tit = v.partition('=')
            filas.append((c, (x0, y0, x1, y1), n.strip(), (tit or n).strip(), desde or ('1000' if mil else '1200')))
    tits = sorted({f[3] for f in filas})
    XY = V.coordenadas([t for t in tits if not t.startswith('en:')])
    XY.update({'en:' + k: v for k, v in V.coordenadas([t[3:] for t in tits if t.startswith('en:')], 'en').items()})
    for c, (x0, y0, x1, y1), n, tit, desde in filas:
        p = XY.get(tit) or MANO.get(tit)
        if not p: faltan.append(tit); continue
        if not (x0 <= p[0] <= x1 and y0 <= p[1] <= y1): fuera.append((tit, p)); continue
        if tuple(p) in ya: continue
        ya.add(tuple(p))
        ok.append({'n': n, 'c': c, 'p': p, 'y': [y for y in V.ANOS if int(y) >= int(desde)]})
    print('castillos', len(ok)); print('SIN POSICIÓN:', '; '.join(faltan)); print('FUERA:', fuera)
    esc = lambda f, d: open(os.path.join(V.RAIZ, f), 'w', encoding='utf8', newline='\n').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
    esc('castillos.json', {'t': sorted(ok, key=lambda t: t['n'])})
    esc('alianzas.json', {k: {'p': [x, y], 'c': c, **({'a': 1} if a else {})} for k, (c, x, y, a) in ALIANZAS.items()})


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
