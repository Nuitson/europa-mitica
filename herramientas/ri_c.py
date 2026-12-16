"""«Realms of Power: The Infernal», grupo C «Los demonios en la saga y las bestias corruptas» (caps. 5 a 8, pp. 50-79: demonios corruptores, engañadores y
destructores con sus ejemplos, y las bestias corruptas) para la página «El Reino Infernal» (js/app/saga/reino-infernal.js): data/ri-c.json.

  python -X utf8 herramientas/ri_c.py

Lee libros/en/rop-i.pdf con pdftotext -raw (orden del contenido: los recuadros de cada clase de demonio salen en medio del texto de los ejemplos y su
título, al principio o al final; la página del PDF es la impresa: la 50 del PDF es la 50 del libro), páginas 50 a 79. Cada pestaña dice qué líneas de qué
página toma: los recuadros de clase (Famuli, Decani, Ruchin…) se sacan y se ponen junto a su ejemplo. Los párrafos que el PDF corta en líneas se unen, se
quitan cabeceras y pies y las erratas del libro se copian tal cual.

LAS FICHAS (bloque de Características, Combate, Habilidades y Poderes de cada demonio) NO se copian: ya están, traducidas, en el Bestiario (reino
infernal, js/app/saga/bestiarioinfernal.js); en su lugar va una nota con el enlace. Sí va el texto del libro que no es ficha: la «Appearance» y la historia de
cada demonio, los recuadros de las clases (con su Poder infernal, su Debilidad y sus Poderes), las semillas de relato, el hechizo del recuadro «The Hand of
Glory» y las reglas del capítulo 8 (Virtudes y Defectos de las bestias corruptas).
Texto de «Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-i.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'ri-c.json')
FUENTE = '«Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
# palabras compuestas que el PDF corta en fin de línea y que conservan su guion
GUION = {'tooth-filled', 'well-known', 'well-aware', 'self-important', 'self-importance', 'sun-burnt', 'bat-wings', 'wizard-king', 'long-term', 'god-like', 'ghost-like', 'snake-like', 'brother-demons', 'human-shaped', 'ill-luck', 'self-worth', 'stern-faced', 'story-guide'}


class Ln(str):
    """una línea del PDF; .ind es True si empieza con sangría (primera línea de un párrafo)"""
    ind = False
    ded = False


def pdf(p, modo):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', modo, '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.replace('\x07', '').rstrip() for l in t.replace('\x0c', '').split('\n')]


def pdftxt(p):
    """las líneas de la página en orden de contenido (-raw), marcando las que empiezan con sangría según la maquetación (-layout)"""
    raw, lay = pdf(p, '-raw'), pdf(p, '-layout')
    usado, cols = set(), []
    for i, l in enumerate(raw):
        t = l.strip()
        cols.append(None)
        if len(t) < 22:
            continue
        k = t[:20]
        for j, y in enumerate(lay):
            c = y.find(k)
            while c >= 0 and (j, c) in usado:
                c = y.find(k, c + 1)
            if c >= 0:
                usado.add((j, c)); cols[i] = c
                break
    L = []
    for i, l in enumerate(raw):
        x = Ln(l.strip())
        c, ref = cols[i], None
        if c is not None:
            for j in range(i - 1, -1, -1):
                if cols[j] is not None and abs(cols[j] - c) <= 8:
                    ref = cols[j]
                    break
            if ref is None:
                ref = min(y for y in cols if y is not None and abs(y - c) <= 8)
        x.ind = c is not None and 2 <= c - ref <= 4
        if c is not None and not x.ind:      # o está más a la derecha que las líneas que le siguen (primera línea tras una sangría francesa)
            for j in range(i + 1, len(cols)):
                if cols[j] is not None and abs(cols[j] - c) <= 8:
                    x.ind = 3 <= c - cols[j] <= 6
                    break
        x.ded = c is not None and -5 <= c - ref <= -2       # vuelve al margen tras un bloque con sangría francesa (la historia tras «Appearance:»)
        L.append(x)
    assert L[0] == str(p), (p, L[0])
    L = L[1:]
    while L and L[0] in ('The Infernal', 'Realms of Power'):
        L = L[1:]
    while L and not L[-1].strip():
        L.pop()
    return L


P = {p: pdftxt(p) for p in range(50, 80)}


def idx(p, s, desde=0):
    sig = None
    if isinstance(s, tuple):      # (línea, línea siguiente): la que va seguida de esa otra
        s, sig = s
    for i in range(desde, len(P[p])):
        if ((P[p][i] == s[1:]) if s.startswith('=') else P[p][i].startswith(s)) and (sig is None or (i + 1 < len(P[p]) and P[p][i + 1].startswith(sig))):     # «=texto»: la línea entera
            return i
    raise AssertionError((p, s))


def ex(p, a=None, b=None):
    """líneas de la página p desde la que empieza con a (o el principio) hasta la que empieza con b (sin incluirla; o el final); «=texto»: línea entera"""
    i = 0 if a is None else idx(p, a)
    j = len(P[p]) if b is None else idx(p, b, i + 1)
    return P[p][i:j]


def junta_renglones(a, b):
    """une dos líneas: quita el guion de fin de línea (salvo en las palabras compuestas conocidas)"""
    if re.search(r'\d-$', a) and b[:1].isdigit():
        return a + b
    if a.endswith('-') and not a.endswith(' -') and b[:1].islower():
        pal = a.split(' ')[-1] + b.split(' ')[0]
        if pal.lower().rstrip('.,;:)”’') in GUION:
            return a + b
        UNIDOS.add(pal)
        return a[:-1] + b
    return a + ' ' + b


UNIDOS = set()


def parr(L, heads=(), subs=(), umbral=0.75):
    """líneas -> bloques {h}/{c}/{p}: une las líneas de cada párrafo (una línea con sangría tras un punto, o un renglón corto que acaba en
    punto, cierra el párrafo) y saca los títulos que se le dan (los de varias líneas se escriben con «|»)"""
    L = [x for x in L if x.strip()]
    tit = {}
    for k, lst in (('h', heads), ('c', subs)):
        for t in lst:
            tit[t] = (k, t.replace('|', ' '))
    out_l, i = [], 0
    while i < len(L):
        hecho = False
        for t, (k, plano) in tit.items():
            partes = t.split('|')
            if [str(x) for x in L[i:i + len(partes)]] == partes:
                out_l.append(('T', k, plano)); i += len(partes); hecho = True
                break
        if not hecho:
            out_l.append(L[i]); i += 1
    cuerpo = [x for x in out_l if isinstance(x, str)]
    largos = sorted(len(x) for x in cuerpo)
    W = largos[int(len(largos) * 0.9)] if len(largos) >= 5 else 0
    out, cur, ant = [], '', ''

    def cierra():
        nonlocal cur
        if cur:
            out.append({'p': re.sub(r'\s+', ' ', cur).strip()})
            cur = ''
    for x in out_l:
        if not isinstance(x, str):
            cierra(); out.append({x[1]: x[2]}); ant = ''
            continue
        if cur and (getattr(x, 'ind', False) or getattr(x, 'ded', False)) and ant.endswith(TERMINA):
            cierra()
        cur = junta_renglones(cur, str(x)) if cur else str(x)
        ant = str(x)
        if ant.endswith(TERMINA) and len(ant) < W * umbral:
            cierra()
    cierra()
    return une_cortes(out)


def une_cortes(B):
    """une los párrafos que el cambio de página o de columna corta (el primero no acaba en punto y el siguiente empieza en minúscula)"""
    out = []
    for b in B:
        if out and isinstance(b.get('p'), str) and isinstance(out[-1].get('p'), str) and 'caja' not in b and 'caja' not in out[-1] and (not out[-1]['p'].endswith(TERMINA + (')',)) or (out[-1]['p'].endswith(':') and b['p'][:1].islower())):
            out[-1] = {'p': junta_renglones(out[-1]['p'], b['p'])}
        else:
            out.append(b)
    return out


def parrafos(L, **k):
    return [b['p'] for b in parr(L, **k) if 'p' in b]


def unir(L):
    t = ''
    for x in L:
        t = junta_renglones(t, str(x)) if t else str(x)
    return re.sub(r'\s+', ' ', t).strip()


# ---- las clases de demonio (recuadros): la «Order:», la descripción, y Poder infernal, Debilidad y Poderes
HEAD_PODER = re.compile(r"(\. |\) |^)([A-Z][A-Za-z’' ]*?, (?:\d+|variable|1 or more|1 to 3) points?(?: per victim)?, Init )")


def estadisticas(L):
    """las líneas de Infernal Might / Virtues and Flaws / Weakness / Powers -> párrafos (uno por dato y uno por Poder)"""
    t = unir(L)
    t = re.sub(r' (Infernal Might:|Virtues and Flaws:|Weakness:)', r'\n\1', t)
    t = t.replace(' Powers: ', '\nPowers:\n')
    out = []
    for seg in t.split('\n'):
        seg = HEAD_PODER.sub(lambda m: m.group(1).rstrip() + '\n' + m.group(2), seg)
        out += [x.strip() for x in seg.split('\n') if x.strip()]
    return out


def clase(titulo, L, orden=1):
    """un recuadro de clase: las `orden` primeras líneas son «Order: …»; luego la descripción; desde «Infernal Might:» las estadísticas"""
    L = [x for x in L if x.strip()]
    o = unir(L[:orden])
    resto = L[orden:]
    j = next(i for i, x in enumerate(resto) if x.startswith('Infernal Might:'))
    return {'caja': titulo, 'p': [o] + parrafos(resto[:j]) + estadisticas(resto[j:])}


def caja(titulo, L, **k):
    return {'caja': titulo, 'p': parrafos(L, **k)}


def _bestiario():
    """id -> (nombre, página) de las fichas de js/app/saga/bestiarioinfernal.js"""
    t = open(os.path.join(RAIZ, 'js', 'app', 'saga', 'bestiarioinfernal.js'), encoding='utf8').read()
    return {m.group(1): (m.group(3), int(m.group(2))) for m in re.finditer(r'id: "rpi-([^"]*)", sec: "[^"]*", pag: (\d+), reino: \'infernal\', nombre: "([^"]*)"', t)}


BESTIARIO = _bestiario()


def ficha(id, pag):
    nombre, p = BESTIARIO[id]
    assert p == pag, (id, p, pag)
    return {'n': '[Ficha en el Bestiario (reino infernal): ' + nombre + ', p. ' + str(p) + ']'}


def demonio(titulo, nombre, pag, *texto):
    """un demonio de ejemplo: su nombre, la nota de la ficha y su texto (Appearance e historia)"""
    B = [{'c': titulo}, ficha(nombre, pag)]
    for t in texto:
        B += t if isinstance(t, list) else [t]
    return B


def lst(L, patron):
    pat = re.compile(patron)
    items = []
    for x in L:
        if not x.strip():
            continue
        if pat.match(x) or not items:
            items.append(str(x))
        else:
            items[-1] = junta_renglones(items[-1], str(x))
    return [re.sub(r'\s+', ' ', t).strip() for t in items]


SEC = []


def seccion(id, n, pags, B):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': une_cortes(B)})


def desde_appearance(p, fin_p, fin=None, ini='Appearance:'):
    """el texto de un demonio desde su «Appearance:» en la página p hasta la línea `fin` (si es de otra página, se pasa (p2, fin))"""
    return ex(p, ini, fin)


# ====================================================================================================== CAPÍTULO 5: DEMONIOS COMO CORRUPTORES (pp. 50-57)
# ---- Falsos Dioses
FAMULI = clase('Famuli', ex(53, '=Famuli')[1:], 1)
SEED_LICKSPITTEN = caja('Story Seed: Lickspitten', ex(54, 'The player magi slay'))
seccion('c-5-falsos-dioses', 'Corruptores: Falsos Dioses y famuli', '50-55', (
    [{'n': 'Chapter Five'}, {'h': 'Demons as Corrupters'}] +
    demonio('Adramelech, King of Fire', 'adramelech', 50, parr(ex(50, 'Appearance: As a king', 'Baal-Peor, Lord of Filth'))) +
    demonio('Baal-Peor, Lord of Filth', 'baal-peor', 50, parr(ex(51, 'Appearance: Baal-Peor appears', '=Bomburkhan'))) +
    demonio('Gaap, a Prince of Hell', 'gaap', 52, parr(ex(53, 'Appearance: Gaap appears', 'Guazzo, a Personal'))) +
    [FAMULI] +
    demonio('Lickspitten, a Famulus', 'lickspitten', 54, parr(ex(55, 'Appearance: Lickspitten is a cat', 'Metathiax, Decanus')),
            [SEED_LICKSPITTEN])))

# ---- Vengadores del Mal
DECANI = clase('Decani', ex(52, 'Order: Masters of the Avengers', '=Decani'), 2)
seccion('c-5-vengadores', 'Corruptores: Vengadores del Mal y decani', '52-55', (
    [{'n': 'Chapter Five: Demons as Corrupters'}] + [DECANI] +
    demonio('Metathiax, Decanus of Kidney Diseases', 'metathiax', 55, parr(ex(55, 'Appearance: Metathiax appears', 'Order: Tempters'))) +
    demonio('Guazzo, a Personal Punisher', 'guazzo', 53, parr(ex(54, 'Appearance: Clothed in a white robe', 'Hutriel, the Rod of God'))) +
    demonio('Hutriel, the Rod of God', 'hutriel', 54, parr(ex(54, 'Appearance: Hutriel, like other', 'Lickspitten, a Famulus')))))

# ---- Tentadores
RUCHIN = clase('Ruchin', ex(56, ('Order: Tempters', 'The ruchin'), '=Ruchin'), 1)
INCUBI = clase('Incubi & Succubae', ex(55, 'Order: Tempters', '=Incubi & Succubae'), 1)
SHEDIM = clase('Shedim', ex(57, 'Order: Tempters', '=Shedim'), 1)
# el recuadro «The Hand of Glory»: texto de Valefar, el hechizo (que va al catálogo) y su Efecto
MANO = ex(57, 'Valefar can teach any individual', '=The Hand of Glory')
iS = next(i for i, x in enumerate(MANO) if x == 'Infernal Sleep of the Damned')
iA = next(i for i, x in enumerate(MANO) if x.startswith('A hand of glory renders'))
iE = next(i for i, x in enumerate(MANO) if x.startswith('(Effect:'))
SUENO = {'n': 'Infernal Sleep of the Damned', 'tec': 'Re(In)Me 25', 'pen': 'Pen +0', 'rdt': 'R: Touch, D: Sun, T: Structure',
         'desc': parrafos(MANO[iA:iE]), 'efecto': unir(MANO[iE:])}
HAND = {'caja': 'The Hand of Glory', 'p': parrafos(MANO[:iS]) + [x for x in (MANO[iS], MANO[iS + 1], MANO[iS + 2], MANO[iS + 3])] + SUENO['desc'] + [SUENO['efecto']]}
seccion('c-5-tentadores', 'Corruptores: Tentadores (ruchin, íncubos, shedim, Valefar)', '51-57', (
    [{'n': 'Chapter Five: Demons as Corrupters'}] + [RUCHIN] +
    demonio('Bomburkhan', 'bomburkhan', 51, parr(ex(52, 'Appearance: Bomburkhan appears', 'Druia the Seducer'))) +
    [INCUBI] +
    demonio('Druia the Seducer', 'druia', 52, parr(ex(52, 'Appearance: Druia appears', 'Gaap, a Prince of Hell'))) +
    [SHEDIM] +
    demonio('Nitibus, a Personal Corrupter', 'nitibus', 56, parr(ex(56, 'Appearance: His true appearance', 'Valefar, the Thief'))) +
    demonio('Valefar, the Thief’s Demon', 'valefar', 56, parr(ex(57, 'Appearance: Valefar appears', 'Order: Tempters'))) +
    [HAND]))

# ====================================================================================================== CAPÍTULO 6: DEMONIOS COMO ENGAÑADORES (pp. 58-65)
seccion('c-6-acusadores', 'Engañadores: Acusadores', '58-64', (
    [{'n': 'Chapter Six'}, {'h': 'Demons as Deceivers'}] +
    demonio('Andrew, an Infernal Ghost', 'andrew', 58, parr(ex(58, 'Appearance: Andrew can only', 'Aqrab the Conjurer'))) +
    demonio('Bordelon, a Personal Tormentor', 'bordelon', 60, parr(ex(61, 'Appearance: Bordelon appears', '=Forcas'))) +
    demonio('Miser’s Pot, Bane of the Hoarder', 'olla-avaro', 62, parr(ex(63, 'Appearance: The Miser’s Pot looks', 'Nithael, the Great Leveller'))) +
    demonio('Nithael, the Great Leveller', 'nithael', 63, parr(ex(64, 'Appearance: Nithael takes', 'Premnenosyne, False')))))

ENERVATORS = clase('Enervators', ex(61, 'Order: Deluders', '=Enervators'), 1)
WATCHERS = clase('Watchers', ex(64, 'Order: Dukes of the Deluders', '=Watchers'), 1)
SOLOMON = clase('Spirits of Solomon', ex(63, 'Order: Deluders', '=Spirits of Solomon'), 1)
seccion('c-6-embaucadores', 'Engañadores: Embaucadores (Aqrab, Forcas y los vigilantes)', '58-64', (
    [{'n': 'Chapter Six: Demons as Deceivers'}] +
    demonio('Aqrab the Conjurer', 'aqrab', 58, parr(ex(58, 'Appearance: In her natural form', '=Demons as Deceivers') + ex(59, None, 'Ataf the Separator'))) +
    [ENERVATORS, WATCHERS] +
    demonio('Forcas', 'forcas', 61, parr(ex(62, 'Appearance: His natural form', 'Miser’s Pot, Bane'))) +
    [SOLOMON]))

DRAGONS = clase('Infernal Dragons', ex(62, 'Order: Masters of the Spirits of', '=Infernal Dragons'), 2)
BUENA = clase('Men of Good Intent', ex(62, 'Order: Spirits of Deceit', '=Men of Good Intent'), 1)
seccion('c-6-espiritus-engano', 'Engañadores: Espíritus del Engaño (Ataf, Berith, dragones, Premnemosyne)', '59-65', (
    [{'n': 'Chapter Six: Demons as Deceivers'}] +
    demonio('Ataf the Separator', 'ataf', 59, parr(ex(59, 'Appearance: Ataf’s natural form', 'Berith the Ennobler'))) +
    demonio('Berith the Ennobler', 'berith', 59, parr(ex(60, 'Appearance: Berith appears', 'Bordelon, a Personal'))) +
    [DRAGONS, BUENA] +
    demonio('Premnenosyne, False Prophetess', 'premnemosyne', 64, parr(ex(65, 'Appearance: This demoness')))))

# ====================================================================================================== CAPÍTULO 7: DEMONIOS COMO DESTRUCTORES (pp. 66-76)
HIJAS = caja('Story Seed: The Demon’s Daughter', ex(67, 'Architectus raises children', '=Story Seed: The Demon’s Daughter'))
QUINTA = clase('Demons of the Fifth Trump', ex(68, 'Order: Furies', 'Demons of the Fifth Trump Story Seed'), 1)
SEED_QUINTA = caja('Story Seed: Demons of the Fifth Trump', ex(68, 'A group of Luciferans'))
DIBBUKIM = clase('Dibbukim', ex(69, ('Order: Furies', 'A dibbuk'), '=Dibbukim'), 1)
seccion('c-7-furias', 'Destructores: Furias', '66-75', (
    [{'n': 'Chapter Seven'}, {'h': 'Demons as Destroyers'}] +
    demonio('Architectus, Demon Builder', 'architectus', 66, parr(ex(66, 'Appearance: Architectus’s natural form', 'Demons as Destroyers'))) +
    [HIJAS] +
    demonio('Bael, Destroyer of Nations', 'bael', 67,
            parr(ex(67, 'Appearance: Bael appears', 'Order: Aerial Powers') + ex(68, None, 'Fimus, Warrior Demon'))) +
    [QUINTA, SEED_QUINTA] +
    demonio('Gavi, a Dibbuk', 'gavi', 69, parr(ex(69, 'Appearance: None; if seen', 'Order: Furies'))) +
    [DIBBUKIM] +
    demonio('Sabaoth', 'sabaoth', 75, parr(ex(75, 'Appearance: In their natural form', '=Thaphaboath')))))

AETHNICI = clase('Aethnici', ex(67, 'Order: Aerial Powers', '=Aethnici'), 1)
FICTILES = clase('Fictiles', ex(69, 'Order: Aerial Powers', '=Fictiles'), 1)
LUCIFUGES = clase('Lucifuges', ex(71, 'Order: Aerial Powers', '=Lucifuges'), 1)
seccion('c-7-potencias-aereas', 'Destructores: Potencias Aéreas', '67-76', (
    [{'n': 'Chapter Seven: Demons as Destroyers'}] + [AETHNICI] +
    demonio('Fimus, Warrior Demon', 'fimus', 68, parr(ex(68, 'Appearance: Fimus appears', 'Order: Furies') + ex(69, None, 'Gavi, a Dibbuk'))) +
    [FICTILES, LUCIFUGES] +
    demonio('Morrighu, the Screech-Hag', 'morrighu', 73, parr(ex(73, 'Appearance: Morrighu appears', '=Naonhaithya'))) +
    demonio('Rahab, Prince of the Primordial Sea', 'rahab', 74, parr(ex(74, 'Appearance: Rahab appears'))) +
    demonio('Xaphan, Forge-man of Hell', 'xaphan', 76, parr(ex(76, 'Appearance: Unusually for the Aerial')))))

MERRY = clase('Merry Devils', ex(73, 'Order: Vessels of Iniquity', '=Merry Devils'), 1)
REVENERS = clase('Reveners', ex(75, 'Order: Vessels of Iniquity', '=Reveners'), 1)
SEED_HULIKANG = caja('Story Seed: Hulikang', ex(72, 'A vis source takes the form'))
seccion('c-7-vasos-iniquidad', 'Destructores: Vasos de Iniquidad', '70-75', (
    [{'n': 'Chapter Seven: Demons as Destroyers'}] +
    demonio('Golab, Foe of the Seraphim', 'golab', 70, parr(ex(70, 'Appearance: In common with all Vessels', 'Gourmand the'))) +
    demonio('Gourmand the Sweet-Toothed', 'gourmand', 70, parr(ex(70, 'Appearance: Gourmand manifests') + ex(71, None, 'Hulikang, a Rabble Rouser'))) +
    [MERRY] +
    demonio('Hulikang, a Rabble Rouser', 'hulikang', 71,
            parr(ex(71, 'Appearance: In human form, Hulikang', 'Order: Tempters') + ex(72, None, 'Mahonin')), [SEED_HULIKANG]) +
    demonio('Naonhaithya', 'naonhaithya', 73, parr(ex(74, 'Appearance: Naonhaithya’s true form', 'Rahab, Prince of the'))) +
    [REVENERS]))

LILIN = clase('Lilin', ex(71, 'Order: Tempters', '=Lilin'), 1)
MAGGOTS = clase('Maggots', ex(72, ('Order: Tempters', 'The larvae'), '=Maggots'), 1)
MAZZIKIM = clase('Mazzikim', ex(73, 'Order: Tempters', '=Mazzikim'), 1)
seccion('c-7-tentadores', 'Destructores: Tentadores (lilin, gusanos, mazzikim)', '71-76', (
    [{'n': 'Chapter Seven: Demons as Destroyers'}] + [LILIN] +
    demonio('Mahonin', 'mahonin', 72, parr(ex(72, 'Appearance: Indistinguishable from other', 'Morrighu, the Screech-Hag'))) +
    [MAGGOTS, MAZZIKIM] +
    demonio('Thaphaboath', 'thaphaboath', 75, parr(ex(76, 'Appearance: Thaphaboath appears', 'Xaphan, Forge-man')))))

# ====================================================================================================== CAPÍTULO 8: BESTIAS CORRUPTAS (pp. 77-79)
TIPO = {'Corrupted Beast': 1, 'Demonic Weakness': 2, 'Ferocity': 1, 'Horrifying Appearance': 2, 'Greater Infernal Power': 2, 'Lesser Infernal Power': 2}


def virtud(p, titulo, fin=None):
    """una Virtud o Defecto de las bestias corruptas: su nombre, su tipo y su texto (todo en un solo párrafo)"""
    L = ex(p, '=' + titulo, fin)[1:]
    n = TIPO[titulo]
    return [{'c': titulo}, {'f': unir(L[:n])}, {'p': unir(L[n:])}]


iB = idx(78, 'The creature has a pair of huge')
EJ_ASPECTO = lst(P[78][iB:iB + 19], r'^(The creature|There is)')
RESUMEN = ex(77, 'Compulsory Flaw: Corrupted Beast', 'Chapter Eight')
iV, iO = idx(77, 'Virtues:'), idx(77, 'Optional Flaws:')
PERRO = ex(79, 'Appearance: This huge dog', '=Demonic Steed')
CORCEL = ex(79, 'Appearance: A fearsome black stallion')
iPh = next(i for i, x in enumerate(PERRO) if x.startswith('This corrupted beast was created'))
iCh = next(i for i, x in enumerate(CORCEL) if x.startswith('This horse is one of three'))
seccion('c-8-bestias', 'Bestias corruptas: reglas y ejemplos', '77-79', (
    [{'n': 'Chapter Eight'}, {'h': 'Corrupted Beasts'},
     {'p': unir(P[77][1:21])}, {'p': unir(P[77][21:44])}] +
    virtud(77, 'Corrupted Beast', '=Demonic Weakness') + virtud(77, 'Demonic Weakness', 'Virtues & Flaws for') +
    [{'caja': 'Virtues & Flaws for Corrupted Beasts', 'p': [unir(RESUMEN[:iV - idx(77, 'Compulsory Flaw: Corrupted Beast')]), unir(P[77][iV:iO]), unir(P[77][iO:iO + 3])]}] +
    virtud(78, 'Ferocity', '=Horrifying Appearance') + virtud(78, 'Horrifying Appearance', '=Greater Infernal Power') +
    [{'caja': 'Example Horrifying Appearances', 'p': EJ_ASPECTO}] +
    virtud(78, 'Greater Infernal Power', '=Lesser Infernal Power') + virtud(78, 'Lesser Infernal Power', 'Example Horrifying') +
    [{'p': unir(ex(79, None, '=Two-Headed Hound'))}] +
    demonio('Two-Headed Hound', 'perro-bicefalo', 79, {'p': unir(PERRO[:iPh])}, {'p': unir(PERRO[iPh:])}) +
    demonio('Demonic Steed', 'corcel-demoniaco', 79, {'p': unir(CORCEL[:iCh])}, {'p': unir(CORCEL[iCh:])})))


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    print('pestañas:', len(SEC), '| hechizo del libro:', SUENO['n'])
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    if os.environ.get('RI_DEBUG'):
        print('guiones quitados:', sorted(UNIDOS))


if __name__ == '__main__':
    main()
