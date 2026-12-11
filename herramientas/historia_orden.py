"""Hace data/historia.json: la historia de la Orden y los eventos históricos que salen en la Crónica (saga/cronica.js), con los
filtros «Historia de la Orden» y «Eventos históricos».

- La cronología de las Castas: el Apéndice de «Casas de Hermes: Castas» (pág. 152), que ya está en data/cronologia.json
  (lo hace herramientas/cronologia_castas.py). Se toma tal cual; solo se marcan como eventos históricos las fechas que no son
  de la Orden.
- Las fechas de la historia de cada Casa de «Casas de Hermes: Societates» y «Cultos Mistéricos». Esos libros no traen una
  cronología: las fechas salen del texto de sus capítulos (abajo, EVENTOS). El título es un resumen propio; el detalle es el
  párrafo del libro, que el script busca por un trozo de su texto y del que saca la página.
- Unos pocos eventos históricos de la Península, de «El Tribunal de Iberia» (cap. II), y los que nombran los libros de las Casas.

Uso: python herramientas/historia_orden.py   (lee libros/es/*.pdf con pdftotext)
Texto de los libros (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0. """
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = {'HoH:TL': 'hoh-tl', 'HoH:S': 'hoh-s', 'HoH:MC': 'hoh-mc', 'TdI': 'tdi'}
# la página impresa es la del PDF menos uno en los cuatro libros
DESFASE = {'HoH:TL': 1, 'HoH:S': 1, 'HoH:MC': 1, 'TdI': 1}
FUENTES = {
    'HoH:TL': '«Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0',
    'HoH:S': '«Casas de Hermes: Societates» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0',
    'HoH:MC': '«Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0',
    'TdI': '«El Tribunal de Iberia: Finis Terrae» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0',
}

# [año, año final o None, 'orden' | 'historia', [Casas], título (resumen propio), libro, trozo del párrafo del libro]
EVENTOS = [
    # «Casas de Hermes: Societates»
    [729, None, 'orden', ['Jerbiton'], 'Nace Flavius, el futuro Jerbiton, en un valle de los Alpes.', 'HoH:S', 'El Fundador nació en un apartado valle alpino en el 729'],
    [729, None, 'historia', ['Jerbiton'], 'El emperador León III ordena destruir las imágenes de Cristo y de los santos.', 'HoH:S', 'que en el 729 había decretado que todas las imágenes'],
    [732, None, 'historia', ['Flambeau'], 'Carlos Martel vence a los musulmanes en Poitiers, tras cruzar ellos los Pirineos y arrasar las tierras de la familia de Flambeau.', 'HoH:S', 'en la batalla de Poitiers (el 10 de octubre del 732)'],
    [807, None, 'orden', ['Tytalus'], 'Tytalus va a Bohemia para retar a la Reina de las Hadas.', 'HoH:MC', 'fue a Bohemia en al año 807'],
    [820, None, 'orden', ['Flambeau'], 'Flambeau, gastado por un mal ritual de longevidad, llega anciano y débil al año 820.', 'HoH:S', 'el Fundador llegó al año 820 siendo un hombre anciano y débil'],
    [1063, None, 'orden', ['Flambeau', 'Tytalus'], 'Gran Tribunal de 1063: tregua entre Flambeau y Tytalus por las tierras de los Diedne; el primus Flambeau Entisimon dimite.', 'HoH:S', 'negociar una tregua en el Gran Tribunal de 1063'],
    # «Casas de Hermes: Cultos Mistéricos»
    [802, None, 'orden', ['Merinita'], 'Los seguidores de Myanar se rinden a Quendalon; los expulsan de la Casa y los acoge la Casa Bjornaer.', 'HoH:MC', 'se rindieron a Quendalon en el año 802'],
    [804, 806, 'orden', ['Merinita'], 'Según los seguidores de Myanar, ella, convertida en serpiente, ataca Irencillia.', 'HoH:MC', 'lideró los ataques producidos sobre Irencillia en el 804 y el 806'],
    [817, None, 'orden', ['Merinita'], 'Quendalon cuenta en el Gran Tribunal la guerra contra Myanar; nadie rebate su versión.', 'HoH:MC', 'Todos estos sucesos fueron anunciados en el Gran Tribunal del 817'],
    [931, 964, 'orden', ['Merinita'], 'Quendalon deja de verse en público y solo manda delegados a los Grandes Tribunales.', 'HoH:MC', 'Grandes Tribunales del 931 y el 964'],
    [997, None, 'orden', ['Merinita'], 'El Gran Tribunal elige Prima de la Casa Merinita a la joven Rhiannon, descendiente de Quendalon.', 'HoH:MC', 'Los Merinitae que acudieron al Gran Tribunal del año 997'],
    [999, None, 'orden', ['Bjornaer'], 'Encuentro de los Doce Años: las Casas no latinas corren peligro y la Casa Bjornaer se aísla en Crintera.', 'HoH:MC', 'En el Encuentro de los Doce Años del 999'],
    [1004, None, 'orden', ['Bjornaer'], 'Empiezan los ataques a la Casa Diedne; los Bjornaer que quedan fuera se refugian en Crintera.', 'HoH:MC', 'Cuando en 1004 comenzaron los ataques sistemáticos a la Casa Diedne'],
    [1167, None, 'orden', ['Bjornaer'], 'Se ve una Gran Bestia en el Encuentro de los Doce Años, presagio de lo que viene.', 'HoH:MC', 'La última vez que se vio una Gran Bestia fue durante el Encuentro de 1167'],
    [1168, None, 'historia', ['Bjornaer', 'Merinita'], 'Valdemar I de Dinamarca invade la isla de Rügen, donde está Crintera.', 'HoH:MC', 'la invasión de la isla de Rügen por el Rey Valdemar I de Dinamarca en 1168'],
    [1202, None, 'orden', ['Merinita'], 'La Prima Vinaria desaparece y deja el gobierno de la Casa Merinita a Handri.', 'HoH:MC', 'Vinaria desapareció en 1202'],
    [1203, None, 'orden', ['Bjornaer'], 'El agresivo Urgen deja de ser Primus Bjornaer; le sucede la sensata Falke.', 'HoH:MC', 'en el año 1203 dimitió como Primus'],
    [1209, None, 'orden', ['Merinita'], 'Vinaria regresa, sin interés por recuperar su cargo.', 'HoH:MC', 'Vinaria regresó en 1209'],
    # «El Tribunal de Iberia», cap. II (Historia mítica)
    [711, None, 'historia', [], 'Los musulmanes invaden la Península.', 'TdI', 'durante la invasión de Iberia en el 711'],
    [756, None, 'historia', [], 'Los omeyas gobiernan al-Ándalus como emires independientes de Bagdad.', 'TdI', 'Los omeyas gobernaron como emires independientes de Bagdad'],
    [1085, None, 'historia', [], 'Alfonso VI de Castilla toma Toledo.', 'TdI', 'devolvió la capital de los antiguos visigodos a la corona de Castilla en 1085'],
    [1086, None, 'historia', [], 'Los almorávides cruzan el estrecho y llaman al ŷihād.', 'TdI', 'en 1086 los almorávides cruzaron el estrecho'],
    [1137, None, 'historia', [], 'El condado de Barcelona se une al reino de Aragón: nace la corona de Aragón.', 'TdI', 'el nacimiento de la corona de Aragón (1137)'],
    [1143, None, 'historia', [], 'Alfonso VII reconoce la independencia de Portugal: nace el reino.', 'TdI', 'reconoció en 1143 la independencia del reino'],
    [1147, None, 'historia', [], 'Los almohades toman Marrākeš.', 'TdI', 'pusieron cerco a Marrākeš y la tomaron en 1147'],
    [1195, None, 'historia', [], 'Los cristianos pierden la batalla de Alarcos; el papa llama a la cruzada contra los almohades.', 'TdI', 'cuando en 1195 se perdió la batalla de Alarcos'],
    [1212, None, 'historia', [], 'Batalla de las Navas de Tolosa: los ejércitos cristianos se reúnen en Toledo contra los almohades.', 'TdI', 'En 1212 se reunieron en Toledo los ejércitos de Poitou'],
    [1217, None, 'historia', [], 'El papa Honorio III llama a la V cruzada.', 'TdI', 'En 1217, el papa Honorio III llamó a los cristianos'],
]
# las fechas de la cronología de las Castas que no son de la Orden, y Casas que nombran otros libros en esas fechas
HISTORIA_CASTAS = {1185, 1204}
CASAS_EXTRA = {1204: ['Jerbiton']}


def paginas(ab):
    out = subprocess.run(['pdftotext', '-enc', 'UTF-8', os.path.join(RAIZ, 'libros', 'es', PDF[ab] + '.pdf'), '-'], capture_output=True)
    return out.stdout.decode('utf-8', 'replace').split('\f')


def limpia(t):
    t = re.sub(r'-\n(?=[a-záéíóúñ])', '', t)
    return re.sub(r'\s+', ' ', t).strip()


def busca(pags, trozo):
    """El párrafo (una línea en la salida de pdftotext) que tiene el trozo y su página del PDF; la última vez que sale
    (la primera puede ser el índice)."""
    hallado = None
    for i, p in enumerate(pags):
        for linea in p.split('\n'):
            if trozo in limpia(linea):
                hallado = (limpia(linea), i + 1)
    return hallado


def frase(parrafo, trozo):
    """La frase (o frases) del párrafo donde está el trozo: la que tiene la fecha, para el recuadro de la Crónica."""
    i = parrafo.index(trozo)
    fin = [m.end() for m in re.finditer(r'[.!?»](?=\s+[«¿¡(]?[A-ZÁÉÍÓÚÑ0-9])', parrafo)]
    a = max([e for e in fin if e <= i] or [0])
    b = min([e for e in fin if e >= i + len(trozo)] or [len(parrafo)])
    return parrafo[a:b].strip()


def main():
    castas = json.load(open(os.path.join(RAIZ, 'data', 'cronologia.json'), encoding='utf-8'))
    pag_castas = int(str(castas.get('pags', '152')).split('-')[0])
    ev = []
    for e in castas['fechas']:
        x = {'a': e['a']}
        if e.get('b'): x['b'] = e['b']
        x['k'] = 'historia' if e['a'] in HISTORIA_CASTAS else 'orden'
        x['c'] = list(dict.fromkeys(e.get('c', []) + CASAS_EXTRA.get(e['a'], [])))
        x['t'] = e['t']
        x['ref'] = ['HoH:TL', pag_castas, pag_castas + DESFASE['HoH:TL']]
        ev.append(x)
    cache, falta = {}, []
    for a, b, k, c, t, ab, trozo in EVENTOS:
        if ab not in cache: cache[ab] = paginas(ab)
        r = busca(cache[ab], trozo)
        if not r:
            falta.append((ab, trozo)); continue
        parrafo, pdf = r
        x = {'a': a}
        if b: x['b'] = b
        x.update({'k': k, 'c': c, 't': t, 'd': parrafo, 'f': frase(parrafo, trozo), 'ref': [ab, pdf - DESFASE[ab], pdf]})
        ev.append(x)
    if falta:
        sys.exit('No se encuentra en el libro: ' + '; '.join(f'{ab}: «{t}»' for ab, t in falta))
    ev.sort(key=lambda x: (x['a'], x.get('b') or x['a']))
    out = {'fuentes': FUENTES, 'nota': 'Las fechas de las Castas son el Apéndice de «Casas de Hermes: Castas»; las demás salen del texto de los libros, con un título que resume el párrafo. A qué Casas toca cada fecha no es del libro.', 'ev': ev}
    with open(os.path.join(RAIZ, 'data', 'historia.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print(len(ev), 'eventos:', sum(x['k'] == 'orden' for x in ev), 'de la Orden y', sum(x['k'] == 'historia' for x in ev), 'históricos')


if __name__ == '__main__':
    main()
