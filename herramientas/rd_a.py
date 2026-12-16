"""«El Reino Divino» («Realms of Power: The Divine»), grupo A: Introducción y capítulo 2 «Heaven and Earth» (pp. 4-33: qué es el libro, usarlo, el reino divino y
los otros reinos, las historias; auras divinas, el Dominion y las auras empíreas, regiones divinas, seres divinos y nefilim, la Hueste del Cielo, los coros, rasgos
y poderes angélicos, cómo dirigir ángeles y los ángeles de ejemplo) para la página «El Reino Divino» de Ayudas de juego (js/app/saga/reino-divino.js): data/rd-a.json.

  python -X utf8 herramientas/rd_a.py

Lee libros/en/rop-d.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto) y -layout (para saber qué líneas empiezan párrafo
por la sangría). Las páginas del PDF coinciden con las impresas (la 5 trae el «5» impreso). Cada pestaña dice qué líneas de qué página toma (los recuadros se
sacan y se ponen donde toca); los párrafos que el PDF corta en líneas se unen, se quitan cabeceras y pies de página y las ligaduras (ﬁ, ﬂ) pasan a letras sueltas.
Las tablas y las fórmulas en recuadro se montan a mano. El texto es el del libro, en inglés y literal (erratas incluidas). Solo hay PDF en inglés.
Las fichas de los ángeles, los nefilim y los chalkydri ya están, traducidas, en el Bestiario (reino divino, js/app/saga/bestiariodivino.js): aquí van con una nota que
remite a ellas y solo con el texto descriptivo del libro (citas, aspecto e historia).
Texto de «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-d.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'rd-a.json')
FUENTE = '«Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
LIGADURAS = {'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬀ': 'ff', 'ﬃ': 'ffi', 'ﬄ': 'ffl'}
# palabras compuestas que el PDF parte en fin de línea y llevan guion de verdad
CONGUION = {'many-eyed', 'mild-mannered', 'more-powerful', 'un-bloody', 'single-level', 'self-aware', 'god-man', 'well-', 'ex-', 'non-', 'long-winded', 'mind-affecting', 'all-powerful'}
# cabeceras y pies de página (junto al número de página impreso)
CORRE = {'Realms of Power', 'The Divine', 'Chapter One', 'Chapter Two', 'Introduction', 'Heaven and Earth'}


class Ln(str):
    """una línea del PDF; .ind es True si empieza con sangría (primera línea de un párrafo)"""
    ind = False


def con(x, nuevo):
    y = Ln(nuevo)
    y.ind = getattr(x, 'ind', False)
    return y


def pdftxt(p, modo):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', modo, '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    for a, b in LIGADURAS.items():
        t = t.replace(a, b)
    return [re.sub(r'[\x00-\x1f]', '', l).rstrip() for l in t.replace('\x0c', '').split('\n')]


def pagina(p):
    """las líneas de la página en orden de contenido (-raw), marcando las que empiezan con sangría según la maquetación (-layout)"""
    raw, lay = pdftxt(p, '-raw'), pdftxt(p, '-layout')
    usado, cols = set(), []
    for i, l in enumerate(raw):
        t = l.strip()
        cols.append(None)
        if len(t) < 22:
            continue
        for k in (t, t[:20]):  # primero la línea entera (es contigua en la maquetación), si no, sus 20 primeros caracteres
            for j, y in enumerate(lay):
                c = y.find(k)
                while c >= 0 and (j, c) in usado:
                    c = y.find(k, c + 1)
                if c >= 0:
                    usado.add((j, c)); cols[i] = c
                    break
            if cols[i] is not None:
                break
    out = []
    for i, l in enumerate(raw):
        x = Ln(l)
        # sangría de primera línea de párrafo: empieza de 3 a 8 espacios más a la derecha que la línea anterior de su columna (o que el margen de la columna)
        c, ref = cols[i], None
        if c is not None:
            for j in range(i - 1, -1, -1):
                if cols[j] is not None and abs(cols[j] - c) <= 9:
                    ref = cols[j]
                    break
            if ref is None:
                ref = min(y for y in cols if y is not None and abs(y - c) <= 9)
        x.ind = c is not None and 3 <= c - ref <= 8
        out.append(x)
    return out


def sin_pie(p, L):
    """quita el número de página y las cabeceras/pies que lo rodean (el último «p» suelto de la página)"""
    n = [i for i, x in enumerate(L) if x.strip() == str(p)]
    assert n, p
    i = n[-1]
    quita = {i}
    j = i - 1
    while j >= 0 and L[j].strip() in CORRE:
        quita.add(j); j -= 1
    j = i + 1
    while j < len(L) and L[j].strip() in CORRE:
        quita.add(j); j += 1
    return [x for k, x in enumerate(L) if k not in quita and x.strip() != '']


P = {p: [con(x, x.strip()[2:]) if x.strip().startswith('• ') else x for x in sin_pie(p, pagina(p)) if x.strip() != '•'] for p in range(4, 34)}


def junta_lineas(p, *partes):
    """junta líneas consecutivas de título en una sola (la primera que empiece como partes[0])"""
    L = P[p]
    for i in range(len(L) - len(partes) + 1):
        if all(L[i + k].strip() == partes[k] for k in range(len(partes))):
            L[i:i + len(partes)] = [con(L[i], ' '.join(partes))]
            return
    raise AssertionError((p, partes))


for p, *t in [(4, 'What is', 'this Book?'), (4, 'Using', 'this Book'), (4, 'The Divine', 'in Ars Magica'),
              (5, 'The Divine Realm', 'and Other Realms'), (5, 'Divine-Hermetic', 'Relations'),
              (6, 'Using the', 'Divine in', 'Stories'), (6, 'The Divine as', 'a Plot Device'), (6, 'The Divine as', 'a Saga Focus'), (6, 'The Structure', 'of This Book'),
              (7, 'Divine Auras', 'in Play'), (9, 'Who Has the', 'Dominion?'), (10, 'Dominion Power', 'Examples'),
              (11, 'Sample Dominion Aura:', 'Athlit, the Pilgrim’s Castle'), (12, 'Sample Empyreal', 'Aura: The Tree', 'Guarded by Michael'),
              (13, 'Divine', 'Regiones'), (14, 'Sample Celestial', 'Heaven:', 'The Treasury of the', 'Four Winds'), (15, 'Creating Divine', 'Regiones'),
              (26, 'Storyguiding', 'Angels'), (27, 'Example', 'Angels'), (27, 'Asuryal, Herald of', 'Deliverance'),
              (28, 'Azrael, the', 'Archangel of Death'), (28, 'Camuel, the', 'Dark Angel'), (29, 'Gabriel, the', 'Archangel of Prophecy'),
              (30, 'Kolazonta,', 'the Chastiser'), (30, 'St. Michael, Captain', 'of the Lord’s Host'), (31, 'Midael, Captain of', 'the Celestial Army'),
              (32, 'Munkar and Nakir,', 'the Questioners')]:
    junta_lineas(p, *t)


def seg(p, a=None, b=None):
    """las líneas de la página p desde la que empieza con «a» hasta la que empieza con «b» (sin incluirla); «=x» pide línea exacta; «x#2», la segunda vez que aparece"""
    L = P[p]

    def donde(m):
        n, explicito = 1, False
        r = re.match(r'^(.*)#(\d)$', m)
        if r:
            m, n, explicito = r.group(1), int(r.group(2)), True
        ex = m.startswith('=')
        t = m[1:] if ex else m
        return [k for k, x in enumerate(L) if (x.strip() == t if ex else x.strip().startswith(t))], n, explicito
    i = 0
    if a is not None:
        ks, n, _ = donde(a)
        assert len(ks) >= n, (p, a)
        i = ks[n - 1]
    j = len(L)
    if b is not None:
        ks, n, explicito = donde(b)
        ks = ks if explicito else [k for k in ks if k > i]
        assert len(ks) >= n, (p, a, b)
        j = ks[n - 1]
        assert j > i, (p, a, b)
    R = L[i:j]
    while R and not R[-1].strip():
        R = R[:-1]
    return R


# párrafos nuevos aunque la línea anterior no acabe en punto (rótulos de las fichas en recuadro) y tras un punto
FORZA = re.compile(r'^(Divine Might: |Personality Traits: |Powers:|STORY HOOK:|Appearance: |If a place ceases to be a site|Midael is one of the captains|\*)')
NUEVO = re.compile(r'^(Exempli Gratia: |Chapter \d: |Example: |(Shamayim|Raqia|Shehaqin|Machonon|Mathey|Zebul|Araboth): |'
                   r'(Chaioth ha-Qadesh|Ofanim|Aralim|Chasmalim|Seraphim|Malachim|Elohim|Bene Elohim|Kerubim|Ishim): |(Israfel|Metatron|Raphael|Uriel): |'
                   r'All angels (possess|may)|No angel will|(Angelic Mantle|Enfolding|Envisioning), \d|'
                   r'[A-Z][A-Za-z’ ]{3,40}, (\d|one or|variable|0 or|0 points)[^:]{0,40}, [+–-]?\d?[^:,]{0,12}:( |$))')


def pega(cur, x):
    """une la línea x al párrafo cur (guion de fin de línea)"""
    if cur.endswith('-') and not cur.endswith(' -') and not cur.endswith('—'):
        if x[:1].islower():
            a = cur.split(' ')[-1] + x.split(' ')[0]
            palabra = (cur.split(' ')[-1][:-1] + x.split(' ')[0]).lower().strip('.,;:)”')
            if a.lower().strip('.,;:)”') in CONGUION:
                return cur + x
            PEGADAS.append(palabra)
            return cur[:-1] + x
        if x[:1].isupper() or x[:1].isdigit():
            return cur + x
    return cur + ' ' + x


PEGADAS = []


def parr(L, heads=(), subs=(), W=None):
    """líneas -> bloques {h}/{c}/{p}/{n}: une las líneas de cada párrafo (guion de fin de línea, línea corta que acaba en punto, línea en
    blanco, sangría de primera línea o línea que empieza con un rótulo de ficha), y saca los títulos que se le dan"""
    IND = [getattr(x, 'ind', False) for x in L]
    L = [x.strip() for x in L]
    largos = sorted(len(x) for x in L if x and x not in heads and x not in subs)
    if W is None:
        W = largos[int(len(largos) * 0.85)] if len(largos) >= 6 else 0
    out, cur = [], ''

    def cierra():
        nonlocal cur
        if cur:
            out.append({'p': re.sub(r'\s+', ' ', cur).strip()})
            cur = ''
    ant = ''
    for k, x in enumerate(L):
        if not x:
            cierra(); ant = ''
            continue
        if x in heads or x in subs:
            cierra(); out.append({'h' if x in heads else 'c': x}); ant = ''
            continue
        if cur and IND[k] and ant.endswith(TERMINA):
            cierra()
        if cur and NUEVO.match(x) and ant.endswith(TERMINA):
            cierra()
        if cur and FORZA.match(x):
            cierra()
        if cur:
            cur = pega(cur, x)
        else:
            cur = x
        ant = x
        if x.endswith(TERMINA) and len(x) < W - 6 and not (x.endswith(':') and NUEVO.match(x)):
            cierra(); ant = ''
    cierra()
    return out


def lista(L, starts):
    """líneas de una lista con viñetas -> bloque {l}: cada elemento empieza en una línea que empieza con alguna de «starts»"""
    items, cur = [], None
    for x in L:
        t = x.strip()
        if not t:
            continue
        if any(t.startswith(s) for s in starts):
            if cur is not None:
                items.append(cur)
            cur = t
        else:
            assert cur is not None, t
            cur = pega(cur, t)
    if cur is not None:
        items.append(cur)
    return {'l': [re.sub(r'\s+', ' ', i).strip() for i in items]}


def caja(titulo, L, W=None, extra=()):
    """un recuadro: sus párrafos van dentro; «extra»: párrafos más, al final"""
    B = parr(L, (), (), W)
    return {'caja': titulo, 'p': [list(b.values())[0] for b in B] + list(extra)}


def caja_ep(titulo, epi, L, k=1):
    """un recuadro que abre con una cita (con su fuente en un párrafo aparte)"""
    E = ep(epi, k)
    B = parr(L)
    return {'caja': titulo, 'p': [E[0]['p'], E[1]['n']] + [list(b.values())[0] for b in B]}


def secuencia(*partes):
    """partes: tuplas (líneas, heads, subs) -> se unen y pasan a párrafos; dict o lista de dict = bloques ya hechos, en orden"""
    out, lineas = [], []
    for x in partes:
        if isinstance(x, tuple):
            lineas.append(x)
            continue
        if lineas:
            out += parrafos_de(lineas); lineas = []
        out += x if isinstance(x, list) else [x]
    if lineas:
        out += parrafos_de(lineas)
    return out


def parrafos_de(partes):
    L, heads, subs = [], set(), set()
    for l, h, c in partes:
        L += l; heads |= set(h); subs |= set(c)
    return parr(L, heads, subs)


def S(L, h=(), c=()):
    return (L, h, c)


def H(t):
    return {'h': t}


def C(t):
    return {'c': t}


def F(t):
    return {'f': t}


def N(t):
    return {'n': t}


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota: d['nota'] = nota
    return {'tabla': d}


SEC = []


def seccion(id, n, pags, B):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': B})


def ep(L, k=1):
    """cita con su fuente: párrafo con la cita + nota con las k últimas líneas (la referencia)"""
    L = [x.strip() for x in L]
    cuerpo, fuente = L[:-k], L[-k:]
    cur = cuerpo[0]
    for x in cuerpo[1:]:
        cur = pega(cur, x)
    return [{'p': re.sub(r'\s+', ' ', cur).strip()}, {'n': re.sub(r'\s+', ' ', ' '.join(fuente)).strip()}]


def ficha(nombre_es, p):
    return N('[Ficha en el Bestiario (reino divino): ' + nombre_es + ', p. ' + str(p) + ']')


# ---------------------------------------------------------------------------------------------------- 1. Qué es este libro (p. 4)
seccion('a-intro', 'Qué es este libro', '4', secuencia(
    N('Chapter One'),
    H('Introduction'),
    S(seg(4, 'Welcome to The Divine', '=What is this Book?')),
    H('What is this Book?'),
    S(seg(4, 'Realms of Power: The Divine supple', '=What this Book is Not')),
    C('What this Book is Not'),
    S(seg(4, 'This book is not a revision', '=Using this Book'))))

# ---------------------------------------------------------------------------------------------------- 2. Usar el libro (pp. 4-5)
seccion('a-usar', 'Usar el libro: lo divino en Ars Magica', '4-5', secuencia(
    H('Using this Book'),
    S(seg(4, 'Ars Magica is a game', '=The Divine in Ars Magica')),
    C('The Divine in Ars Magica'),
    S(seg(4, 'In Ars Magica, it is an in-game') + seg(5, 'real. Through the Dominion', '=The Divine Realm and Other Realms'))))

# ---------------------------------------------------------------------------------------------------- 3. El reino divino y los otros reinos (pp. 5-6)
seccion('a-reinos', 'El reino divino y los otros reinos', '5-6', secuencia(
    H('The Divine Realm and Other Realms'),
    S(seg(5, 'There are many theories', '=MAGIC')),
    C('MAGIC'),
    S(seg(5, 'If the erudite', '=FAERIE')),
    C('FAERIE'),
    S(seg(5, 'Arcadia and its', '=INFERNAL')),
    C('INFERNAL'),
    S(seg(5, 'Conflict between', '=Divine-Hermetic Relations') + seg(6, 'most occupied', '=Using the Divine in Stories')),
    caja('Divine-Hermetic Relations', seg(5, 'Wise Hermetic'))))

# ---------------------------------------------------------------------------------------------------- 4. Lo divino en las historias (p. 6)
seccion('a-historias', 'Usar lo divino en las historias', '6', secuencia(
    H('Using the Divine in Stories'),
    S(seg(6, 'Although the Divine realm', '=The Divine as a Plot Device')),
    C('The Divine as a Plot Device'),
    S(seg(6, 'Saints and angels are excellent', '=The Divine as a Saga Focus')),
    C('The Divine as a Saga Focus'),
    S(seg(6, 'With the Divine as the focus', '=The Incidental Divine')),
    C('The Incidental Divine'),
    S(seg(6, 'Unless the covenant', '=The Structure of This Book'))))

# ---------------------------------------------------------------------------------------------------- 5. Estructura del libro (p. 6)
seccion('a-estructura', 'La estructura del libro', '6', secuencia(
    H('The Structure of This Book'),
    S(seg(6, 'The Divine has been organized', '=LUX DEI: THE LIGHT OF GOD')),
    C('LUX DEI: THE LIGHT OF GOD'),
    S(seg(6, 'Chapter 2: Heaven and Earth', '=DOMUS DEI: THE HOUSES OF GOD')),
    C('DOMUS DEI: THE HOUSES OF GOD'),
    S(seg(6, 'Chapter 4: Mythic Christianity'))))

# ---------------------------------------------------------------------------------------------------- 6. El reino divino y el aura divina (p. 7)
seccion('a-aura-div', 'Cielo y tierra: el aura divina', '7', secuencia(
    N('Chapter Two'),
    H('Heaven and Earth'),
    ep(seg(7, 'In the beginning God created', 'The Divine Realm is a place')),
    S(seg(7, 'The Divine Realm is a place', '=Divine Auras in Play')),
    caja('The Four Worlds', seg(7, 'According to Jewish kabbalists'))))

# ---------------------------------------------------------------------------------------------------- 7. Auras divinas en juego (pp. 7-9)
seccion('a-aura-juego', 'Auras divinas en juego', '7-9', secuencia(
    H('Divine Auras in Play'),
    S(seg(7, 'To encounter a Divine aura', '=The Four Worlds') + seg(8, 'worship, or radiating', '=MUNDANE REACTION TO THE DIVINE')),
    C('MUNDANE REACTION TO THE DIVINE'),
    S(seg(8, 'A pious character', 'And thence those men') + seg(9, 'cant holy traits', '=MAGICAL REACTION TO THE DIVINE')),
    C('MAGICAL REACTION TO THE DIVINE'),
    S(seg(9, 'When exposed to a Divine aura', '=FAERIE REACTION TO THE DIVINE')),
    C('FAERIE REACTION TO THE DIVINE'),
    S(seg(9, 'Most fay find', '=INFERNAL REACTION TO THE DIVINE')),
    C('INFERNAL REACTION TO THE DIVINE'),
    S(seg(9, 'Hate and fear', '=The Dominion'))))

# ---------------------------------------------------------------------------------------------------- 8. Los siete cielos (p. 8)
seccion('a-cielos', 'Los siete cielos', '8', secuencia(
    H('The Seven Heavens'),
    ep(seg(8, 'And thence those men', 'The Halls of Heaven')),
    S(seg(8, 'The Halls of Heaven', '=The Seven Heavens'))))

# ---------------------------------------------------------------------------------------------------- 9. El Dominion (pp. 9-11)
T_DOM = tabla('Dominion Power Examples', ['Area', 'Aura rating'], [
    ['Rural area', '1'], ['Town or fortification', '2'], ['City', '3'], ['Consecrated ground', '3-5'], ['Small Church', '4'], ['Large Church or Cathedral', '5'],
    ['Site of pilgrimage or veneration', '4-8'], ['St Peter’s Basilica, Church of Holy Wisdom, the Dome of the Rock, Mt. Sinai', '5-10']])
seccion('a-dominion', 'El Dominion: fuerza y alcance', '9-11', secuencia(
    H('The Dominion'),
    ep(seg(9, 'But the mercy of the Lord', 'Fundamentally the Dominion')),
    S(seg(9, 'Fundamentally the Dominion', '=DOMINION POWER')),
    C('DOMINION POWER'),
    S(seg(9, 'As laid out in Ars Magica', '=Who Has the Dominion?') + seg(10, '10. The Dominion', '=CONFLICTING AURAS')),
    caja('Dominion Power Examples', seg(10, 'A quick guide', '=AREA AURA RATING')),
    T_DOM,
    caja('Who Has the Dominion?', seg(9, 'The Dominion manifests wherev')),
    C('CONFLICTING AURAS'),
    S(seg(10, 'More so than other auras', '=Dominion Power Examples') + seg(11, 'Dominion will trump', '=CREATING A DOMINION AURA'))))

# ---------------------------------------------------------------------------------------------------- 10. Crear el Dominion (pp. 11-12)
seccion('a-dominion-crear', 'Crear el Dominion; la Eucaristía; Athlit', '11-12', secuencia(
    C('CREATING A DOMINION AURA'),
    S(seg(11, 'Dominion auras do not spring', '=DOMINION RITE:')),
    F('DOMINION RITE: Communication + Theology (or Dominion Lore) + stress die vs. Ease Factor 6'),
    S(seg(11, 'Successfully performed', '=Holy of Holies') + seg(12, 'be made. The same person', '=Empyreal Auras')),
    caja('Holy of Holies', seg(11, 'Apart from the Dominion', 'Built by the Franks')),
    caja('Sample Dominion Aura: Athlit, the Pilgrim’s Castle', seg(11, 'Built by the Franks', '=Sample Dominion Aura: Athlit, the Pilgrim’s Castle'))))

# ---------------------------------------------------------------------------------------------------- 11. Auras empíreas (pp. 12-13)
seccion('a-empireas', 'Auras empíreas', '12-13', secuencia(
    H('Empyreal Auras'),
    ep(seg(12, 'Among them was a tree', 'Empyreal auras are less common')),
    S(seg(12, 'Empyreal auras are less common', '=EMPYREAL AURA POWER')),
    C('EMPYREAL AURA POWER'),
    S(seg(12, 'People and relics only', '=Sample Empyreal Aura: The Tree Guarded by Michael') + seg(13, 'were to spend', '=Divine Regiones')),
    caja('Sample Empyreal Aura: The Tree Guarded by Michael', seg(12, 'When patriarch Enoch'))))

# ---------------------------------------------------------------------------------------------------- 12. Regiones divinas y terrestres (pp. 13-14)
seccion('a-terrestres', 'Regiones divinas: las terrestres', '13-14', secuencia(
    H('Divine Regiones'),
    ep(seg(13, 'Have ye not known?', 'The Bible and the various')),
    S(seg(13, 'The Bible and the various', '=Terrestrial Regiones')),
    H('Terrestrial Regiones'),
    ep(seg(13, 'And after that he took me', 'Legendary churches')),
    S(seg(13, 'Legendary churches', '=INSIDE TERRESTRIAL REGIONES')),
    C('INSIDE TERRESTRIAL REGIONES'),
    S(seg(13, 'Upon entering a terrestrial regio, vis', 'In 2 Corinthians 12') + seg(14, 'the most humble regio', '=INHABITANTS')),
    C('INHABITANTS'),
    S(seg(14, 'Most of the native inhabitants', '=Celestial Regiones')),
    caja('Sample Terrestrial Regio: Lake Acherusia', seg(13, 'In 2 Corinthians 12', '=Sample Terrestrial Regio: Lake Acherusia'))))

# ---------------------------------------------------------------------------------------------------- 13. Regiones celestiales (pp. 14-15)
seccion('a-celestiales', 'Regiones divinas: las celestiales', '14-15', secuencia(
    H('Celestial Regiones'),
    ep(seg(14, 'And they brought me to a place', 'The Vault of the Sky')),
    S(seg(14, 'The Vault of the Sky', '=INSIDE CELESTIAL REGIONES')),
    C('INSIDE CELESTIAL REGIONES'),
    S(seg(14, 'For mundanes who enter', '=OVERCOME CELESTIAL')),
    F('OVERCOME CELESTIAL DISORIENTATION: Stamina + Dominion Lore + stress dice'),
    F('CELESTIAL DISORIENTATION EASE FACTOR: Regio Rating x3'),
    S(seg(14, 'A character with Parma Magica', '=Sample Celestial Heaven: The Treasury of the Four Winds') + seg(15, 'may spend one to ignore', '=CELESTIAL DISORIENTATION#1')),
    F('CELESTIAL DISORIENTATION PENALTY: regio rating x3'),
    S(seg(15, 'Due to the unrestrained essence', '=PROLONGED EXPOSURE LIMIT:')),
    F('PROLONGED EXPOSURE LIMIT: Stamina + Parma Magica (or similar) Ability + 3'),
    F('FATIGUE LOSS AFTER EXPOSURE LIMIT: 1 per hour (days for characters with True Faith)'),
    F('WARPING POINT GAIN AFTER UNCONSCIOUSNESS: regio level per hour (days for characters with True Faith)'),
    S(seg(15, 'Characters with a True Faith Score', '=Inhabitants')),
    H('Inhabitants'),
    S(seg(15, 'Every manner of blessed', '=Creating Divine Regiones')),
    caja('Sample Celestial Heaven: The Treasury of the Four Winds', seg(14, 'Far above the cities'))))

# ---------------------------------------------------------------------------------------------------- 14. Crear regiones divinas (pp. 15-16)
seccion('a-crear-regio', 'Crear regiones divinas', '15-16', secuencia(
    H('Creating Divine Regiones'),
    S(seg(15, 'There are two ways', '=DIVINE CREATURES')),
    C('DIVINE CREATURES'),
    S(seg(15, 'Powerful divine entities') + seg(16, 'regio’s rating', '=THE MYSTIC ARTS')),
    C('THE MYSTIC ARTS'),
    S(seg(16, 'Divine regiones have occasionally', '=SPONTANEOUS REGIONES')),
    C('SPONTANEOUS REGIONES'),
    S(seg(16, 'A spontaneous regio', '=Divine Beings'))))

# ---------------------------------------------------------------------------------------------------- 15. Seres divinos y nefilim (pp. 16-17)
seccion('a-seres', 'Seres divinos, nefilim y chalkydri', '16-17', secuencia(
    H('Divine Beings'),
    S(seg(16, 'Not all beings with Divine', '=Nephilim')),
    H('Nephilim'),
    ep(seg(16, 'The Nephilim were on the earth', 'Praise the Lord')),
    S(seg(17, 'Tales of angels breeding', '=Heaven’s Host')),
    caja_ep('Abbas the Hunted', seg(16, 'Praise the Lord', 'Divine Might: 4 (Corpus)'), seg(16, 'Appearance: Abbas', '=Abbas the Hunted')),
    ficha('Abbas el Perseguido (Nefilim)', 16),
    caja_ep('Chalkydri', seg(17, 'And I looked and saw', 'Divine Might: 10 (Animal)'), seg(17, 'Appearance: Chalkydri', '=Chalkydri')),
    ficha('Chalkydri', 17)))

# ---------------------------------------------------------------------------------------------------- 16. La Hueste del Cielo (pp. 17-18)
seccion('a-hueste', 'La Hueste del Cielo: qué son los ángeles y los coros', '17-18', secuencia(
    H('Heaven’s Host'),
    ep(seg(17, 'Every generous act', 'Amid the perfection')),
    S(seg(17, 'Amid the perfection', '=What are Angels?')),
    H('What are Angels?'),
    ep(seg(17, 'On this account', 'And I looked and saw') + seg(18, 'Supreme Deity', 'Angels are the messengers'), 2),
    S(seg(18, 'Angels are the messengers', '=Angelic Choirs')),
    H('Angelic Choirs'),
    ep(seg(18, 'Suddenly a great company', 'There are three Hierarchies')),
    S(seg(18, 'There are three Hierarchies', '=Angelic Traits')),
    caja('Other Hierarchies', seg(18, 'There is dispute as to precise', '=Other Hierarchies'))))

# ---------------------------------------------------------------------------------------------------- 17. Rasgos y poderes angélicos (pp. 18-19)
seccion('a-rasgos', 'Rasgos, poderes y Características de los ángeles', '18-19', secuencia(
    H('Angelic Traits'),
    ep(seg(18, 'It is a very different thing', 'There is dispute') + seg(19, 'them blessed, is God', 'All angels share certain traits'), 2),
    S(seg(19, 'All angels share certain traits', '=ANGELIC TRAITS')),
    C('ANGELIC TRAITS'),
    S(seg(19, 'All angels possess at least', '=ANGELIC POWERS')),
    C('ANGELIC POWERS'),
    S(seg(19, 'All angels possess the following', '=ANGELIC CHARACTERISTICS')),
    C('ANGELIC CHARACTERISTICS'),
    S(seg(19, 'Angels are creatures of pure intellect', '=ANGELIC FREE WILL')),
    caja('Updating the Bestiary', seg(19, 'There are two divine beings'))))

# ---------------------------------------------------------------------------------------------------- 18. Naturaleza de los ángeles (pp. 19-21)
seccion('a-naturaleza', 'Libre albedrío, sentidos, Nombres verdaderos, magia y auras', '19-21', secuencia(
    C('ANGELIC FREE WILL'),
    S(seg(19, 'All angels possess free will', '=ANGELIC SENSES')),
    C('ANGELIC SENSES'),
    S(seg(19, 'Angels do not have senses', 'Updating the Bestiary') + seg(20, 'direct understanding', '=ANGELIC MOVEMENT')),
    C('ANGELIC MOVEMENT'),
    S(seg(20, 'Angels move without occupying', '=ANGELIC LANGUAGE')),
    C('ANGELIC LANGUAGE'),
    S(seg(20, 'Although angels can perfectly speak', '=ANGELIC TRUE NAMES')),
    C('ANGELIC TRUE NAMES'),
    S(seg(20, 'Each angel has two names') + seg(21, 'even powerful archangels', '=ANGELS AND MAGIC')),
    C('ANGELS AND MAGIC'),
    S(seg(21, 'Although not completely immune', '=ANGELS, AURAS, AND REGIONES')),
    C('ANGELS, AURAS, AND REGIONES'),
    S(seg(21, 'An angel automatically knows', '=Seraphim'))))

# ---------------------------------------------------------------------------------------------------- 19. Serafines, querubines y tronos (pp. 21-22)
seccion('a-coro1', 'Serafines, querubines y tronos', '21-22', secuencia(
    H('Seraphim'),
    ep(seg(21, 'I saw the Lord seated', 'The name “Seraphim”')),
    S(seg(21, 'The name “Seraphim”', '=Cherubim')),
    caja('Angelic Minutiae', seg(21, 'Many Choirs of angels', '=Seraphim#2')),
    caja('Seraphim', seg(21, 'Divine Might: No less than 35')),
    H('Cherubim'),
    ep(seg(21, 'Their entire bodies', 'Cherubim are the receptors')),
    S(seg(21, 'Cherubim are the receptors', 'Angelic Minutiae') + seg(22, 'an abundance or outpouring', '=Thrones')),
    caja('Cherubim', seg(22, 'Divine Might: No less than 25', 'Divine Might: No less than 25#2')),
    H('Thrones'),
    ep(seg(22, 'I lift up my eyes', 'Untainted by any base')),
    S(seg(22, 'Untainted by any base', '=Dominations')),
    caja('Thrones', seg(22, 'Divine Might: No less than 25#2', '=Thrones#2'))))

# ---------------------------------------------------------------------------------------------------- 20. Dominaciones, autoridades y potestades (pp. 22-24)
seccion('a-coro2', 'Dominaciones, autoridades y potestades', '22-24', secuencia(
    H('Dominations'),
    ep(seg(22, 'I saw there a very great light', 'Angelic Dominations represent')),
    S(seg(22, 'Angelic Dominations represent', '=Authorities')),
    caja('Dominations', seg(23, 'Divine Might: No less than 10', '=Dominations Potentates')),
    H('Authorities'),
    ep(seg(22, 'Let every person be subject', 'Authorities are cosmic angels')),
    S(seg(22, 'Authorities are cosmic angels', '=Cherubim') + seg(23, 'welling forth throughout', '=Potentates')),
    caja('Authorities', seg(23, 'Divine Might: No less than 5*', '=Authorities')),
    H('Potentates'),
    ep(seg(23, 'Whosoever therefore resists', 'Divine Might: No less than 5*') + seg(24, 'God, and those who resist', 'Before the Fall, Lucifer')),
    S(seg(24, 'Before the Fall, Lucifer', '=Principalities')),
    caja('Potentates', seg(23, 'Divine Might: No less than 10#2'))))

# ---------------------------------------------------------------------------------------------------- 21. Principados, arcángeles, ángeles y grigori (pp. 24-26)
seccion('a-coro3', 'Principados, arcángeles, ángeles y grigori', '24-26', secuencia(
    H('Principalities'),
    ep(seg(24, 'In the heavenly places', '=Principalities#2') + seg(25, 'but also in that which', 'Principalities watch over')),
    S(seg(25, 'Principalities watch over', '=Archangels')),
    caja('Principalities', seg(24, 'Divine Might: Not less than 5', 'The four most famous')),
    H('Archangels'),
    ep(seg(25, 'Yet Michael the Archangel', 'Although the eighth Choir')),
    S(seg(25, 'Although the eighth Choir', 'Divine Might: No less than 50') + seg(26, 'this reason, archangels', '=Angels')),
    caja('Angelic Princes', seg(24, 'The four most famous', '=Angelic Princes')),
    caja('Archangels', seg(25, 'Divine Might: No less than 50', '=Archangels#2')),
    H('Angels'),
    S(seg(26, 'Angels, the messengers of God', '=Grigori, the Watchers')),
    caja('Angels', seg(26, 'Divine Might: At least 1', '=Angels#2')),
    H('Grigori, the Watchers'),
    ep(seg(26, '…for in his days', 'The Watchers (“grigori”')),
    S(seg(26, 'The Watchers (“grigori”', '=Storyguiding Angels'))))

# ---------------------------------------------------------------------------------------------------- 22. Dirigir ángeles (pp. 26-27)
USOS = seg(27, 'Dire prophecies', '=AS SYMBOLS')
seccion('a-dirigir', 'Dirigir ángeles en las historias', '26-27', secuencia(
    H('Storyguiding Angels'),
    ep(seg(26, 'They will be as the angels', 'Angels, as Divine creatures')),
    S(seg(26, 'Angels, as Divine creatures', '=Story Uses for Angels')),
    C('Story Uses for Angels'),
    S(seg(26, 'Angels are the ultimate deus ex', '=AS CHARACTERS')),
    C('AS CHARACTERS'),
    S(seg(26, 'Angels are not much fun', 'Divine Might: At least 1') + seg(27, 'Some angels take an interest', '=AS HOOKS')),
    C('AS HOOKS'),
    S(seg(27, 'The easiest way to use angels', 'Dire prophecies')),
    lista(USOS, ('Dire prophecies', 'Impossible quests', 'Inexplicable instructions', 'Inscrutable silence', 'Insults and derision', 'Joyous foretelling',
                 'Praises to God', 'Statements that sound', 'Strange tales', 'Warm salutations')),
    C('AS SYMBOLS'),
    S(seg(27, 'By the twelfth century', '=Portraying Angels')),
    H('Portraying Angels'),
    S(seg(27, 'Angels may be near-perfect', '=Example Angels'))))


# ---------------------------------------------------------------------------------------------------- 23-26. Ángeles de ejemplo (pp. 27-33)
def ejemplo(titulo, es, pag, epi, aspecto_desde, hasta, k=1):
    """un ángel de ejemplo: título, cita, nota de la ficha del Bestiario y lo descriptivo (aspecto y relato); epi: líneas de la cita; aspecto_desde:
    (página, inicio) de «Appearance: …»; hasta: lista de segmentos [(página, inicio, fin)] con el aspecto y el relato"""
    B = [H(titulo)]
    if epi:
        B.append(ep(epi, k))
    B.append(ficha(es, pag))
    B.append(S(sum((seg(*s) for s in hasta), [])))
    return secuencia(*B)


seccion('a-ej1', 'Ángeles de ejemplo: Asuryal, Azrael y Camuel', '27-29', secuencia(
    H('Example Angels'),
    ejemplo('Asuryal, Herald of Deliverance', 'Asuryal, Heraldo de la Liberación', 27, seg(27, 'The angel of the Lord encamps', 'Choir: Principality'), None,
            [(27, 'Appearance: Asuryal', None), (28, 'whatever region he is in', '=Azrael, the Archangel of Death')]),
    ejemplo('Azrael, the Archangel of Death', 'Azrael, el Arcángel de la Muerte', 28, None, None,
            [(28, 'Appearance: A massive', '=Camuel, the Dark Angel')]),
    ejemplo('Camuel, the Dark Angel', 'Camuel, el Ángel Oscuro', 28, seg(28, 'And Jacob was left alone', 'Choir: Throne'), None,
            [(28, 'Appearance: Camuel appears', None), (29, 'glory and might', '=Eiael, Aid to the Wise')])))

seccion('a-ej2', 'Ángeles de ejemplo: Eiael, Gabriel y Kolazonta', '29-30', secuencia(
    ejemplo('Eiael, Aid to the Wise', 'Eiael, Ayuda de los Sabios', 29, seg(29, 'They plot mischief', 'Choir: Angel'), None,
            [(29, 'Appearance: Eiael appears', '=Gabriel, the Archangel of Prophecy')]),
    ejemplo('Gabriel, the Archangel of Prophecy', 'Gabriel, Arcángel de la Profecía', 30, seg(29, 'Say (O Muhammad'), None,
            [(30, 'Appearance: Gabriel usually', '=Kolazonta, the Chastiser')]),
    ejemplo('Kolazonta, the Chastiser', 'Kolazonta, el Castigador', 30, seg(30, '…our father Aaron', 'Choir: Angel'), None,
            [(30, 'Appearance: Kolazonta most often', '=St. Michael, Captain of the Lord’s Host')])))

seccion('a-ej3', 'Ángeles de ejemplo: san Miguel y Midael', '30-32', secuencia(
    ejemplo('St. Michael, Captain of the Lord’s Host', 'San Miguel, Capitán de la Hueste Celestial', 30, seg(30, 'But I am to tell you', 'Choir: Archangel'), None,
            [(31, 'Appearance: Michael nearly', '=Midael, Captain of the Celestial Army')]),
    ejemplo('Midael, Captain of the Celestial Army', 'Midael, Capitán del Ejército Celestial', 31, seg(31, 'Let them be turned back', 'Choir: Potentate'), None,
            [(32, 'Appearance: Midael appears', '=Munkar and Nakir, the Questioners')])))

seccion('a-ej4', 'Ángeles de ejemplo: Munkar y Nakir, Nasir y Samuil', '32-33', secuencia(
    ejemplo('Munkar and Nakir, the Questioners', 'Munkar y Nakir, los Interrogadores', 32, None, None,
            [(32, 'Appearance: Two identical', None), (33, 'Messenger of God, upon which', '=Nasir, the Helper')]),
    ejemplo('Nasir, the Helper', 'Nasir, el Ayudante', 33, seg(33, 'As I was unable to walk', 'Choir: Angel'), None,
            [(33, 'Appearance: An unassuming', '=Samuil, Angelic Guide')], 2),
    ejemplo('Samuil, Angelic Guide', 'Samuil, Guía Angélico', 33, seg(33, 'I was in great trouble', 'Choir: Cherubim'), None,
            [(33, 'Appearance: Samuil appears')])))


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    print('guiones quitados:', sorted(set(PEGADAS)))


if __name__ == '__main__':
    main()
