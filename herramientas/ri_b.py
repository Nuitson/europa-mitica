# -*- coding: utf-8 -*-
"""«Realms of Power: The Infernal» (Atlas Games, 2006), grupo B «Pecado, el Diablo y los demonios» (caps. 2 a 4, pp. 20-49: Sin and Temptation, The Devil and the
Origin of Demons, The Infernal Legions y el Directorio de demonios) para la página «El Reino Infernal» (js/app/saga/reino-infernal.js): data/ri-b.json.

  python -X utf8 herramientas/ri_b.py

Lee libros/en/rop-i.pdf con pdftotext -raw (orden del contenido: los recuadros y las etiquetas de orden salen en medio o al final de la página), páginas 20 a 49 del
PDF (la página impresa es la misma). Cada pestaña dice qué líneas de qué página toma (se buscan por el principio de la línea, sin números de línea: los recuadros
se sacan y se ponen donde toca); los párrafos que el PDF corta en líneas se unen (los guiones de fin de línea se quitan salvo en las palabras compuestas que el
libro escribe con guion en otro sitio), se quitan cabeceras, pies de página y las etiquetas de orden del margen. Las tablas se montan a mano mirando -layout y -raw.
El texto es el del libro, en inglés y literal; las erratas del libro se copian tal cual («Sill others», «Beserker Rage», «in is right hand», «taking about»…).
No hay fichas con cifras nuevas (las de los demonios del directorio están en el Bestiario, reino infernal), ni Virtudes, Defectos, Habilidades, hechizos ni guías
de Artes nuevos en estas páginas: no hay catálogo de este grupo.
Texto de «Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-i.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'ri-b.json')
FUENTE = '«Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
PRIMERA, ULTIMA = 20, 49

class Ln(str):
    """una línea del PDF; .ind es True si empieza con sangría (primera línea de un párrafo)"""
    ind = False


def con(x, nuevo):
    y = Ln(nuevo)
    y.ind = getattr(x, 'ind', False)
    return y


def pdftxt(p, modo):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', modo, '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.replace('\x07', '').rstrip() for l in t.replace('\x0c', '').split('\n')]


def pagina(p):
    """las líneas de la página en orden de contenido (-raw), marcando las que empiezan con sangría según la maquetación (-layout)"""
    raw, lay = pdftxt(p, '-raw'), pdftxt(p, '-layout')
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
    out = []
    for i, l in enumerate(raw):
        x = Ln(l)
        c, ref = cols[i], None
        if c is not None:
            for j in range(i - 1, -1, -1):
                if cols[j] is not None and abs(cols[j] - c) <= 8:
                    ref = cols[j]
                    break
            if ref is None:
                ref = min(y for y in cols if y is not None and abs(y - c) <= 8)
        x.ind = c is not None and 2 <= c - ref <= 6
        out.append(x)
    return out


P = {p: pagina(p) for p in range(PRIMERA, ULTIMA + 1)}


# ---------------------------------------------------------------------------------------------------- vocabulario (guiones de fin de línea)
def vocabulario():
    V = set()
    for p in P:
        for l in P[p]:
            for w in re.findall(r"[A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)+", l):
                if not l.rstrip().endswith(w):
                    V.add(w.lower())
    return V


VOC = vocabulario()
COMPUESTAS = {'so-called', 'rank-and-file', 'co-signatory', 'well-oiled', 'self-indulgent', 'self-control', 'self-controlled', 'self-esteem', 'long-term', 'short-term', 'strong-arm', 'bat-like', 'beak-like', 'half-', 'ill-', 'self-declared', 'one-and-a-half', 'life-long'}
HIFEN = []   # (palabra, decisión) de cada guion de fin de línea, para revisarlos


def une(cur, x):
    """une la línea x a cur: quita el guion de fin de línea salvo en las palabras compuestas"""
    if cur.endswith('-') and not cur.endswith(' -') and x[:1].isalpha():
        izq = re.search(r"[A-Za-zÀ-ÿ'’]+(?:-[A-Za-zÀ-ÿ]+)*-$", cur)
        der = re.match(r"[A-Za-zÀ-ÿ'’]+", x)
        if izq and der:
            conGuion = (izq.group(0) + der.group(0)).lower()
            sin = (izq.group(0)[:-1] + der.group(0)).lower()
            if conGuion in VOC or conGuion in COMPUESTAS:
                HIFEN.append((conGuion, 'CON guion')); return cur + x
            HIFEN.append((sin, 'sin guion'))
        return cur[:-1] + x
    if cur.endswith('–') and x[:1].isdigit():   # «(11–» + «15)»
        return cur + x
    return cur + ' ' + x


def A(p, a, nth=1, desde=0):
    """índice de la línea de la página p que empieza por a (la n-ésima; con «=» al principio, que es igual a), buscando desde la línea «desde»"""
    if isinstance(a, int):
        return a - 1
    if isinstance(a, tuple):
        a, nth = a
    n = 0
    for i in range(desde, len(P[p])):
        if (P[p][i].strip() == a[1:]) if a.startswith('=') else P[p][i].strip().startswith(a):
            n += 1
            if n == nth:
                return i
    raise AssertionError('no está «%s» en la p. %d (n=%d)' % (a, p, nth))


def S(p, a, b=None):
    """las líneas de la página p desde la que empieza por a hasta la que empieza por b (sin incluirla); b=None: hasta el final"""
    i = A(p, a)
    j = len(P[p]) if b is None else A(p, b, desde=i + 1)
    L = P[p][i:j]
    while L and not L[-1].strip():
        L = L[:-1]
    return L


def parr(L, brk=(), W=None, nuevo=None):
    """líneas -> párrafos (cadenas): une las líneas de cada párrafo (guion de fin de línea, línea corta que acaba en punto, línea en blanco,
    sangría de primera línea, o línea que empieza por una de las marcas brk / el patrón nuevo)"""
    IND = [getattr(x, 'ind', False) for x in L]
    L = [x.strip() for x in L]
    largos = sorted(len(x) for x in L if x)
    if W is None:
        W = largos[int(len(largos) * 0.85)] if len(largos) >= 6 else 0
    out, cur, ant = [], '', ''

    def cierra():
        nonlocal cur
        if cur:
            out.append(re.sub(r'\s+', ' ', cur).strip())
            cur = ''
    for k, x in enumerate(L):
        if not x:
            cierra(); ant = ''
            continue
        if cur and (x.startswith(tuple(brk)) if brk else False):
            cierra()
        if cur and nuevo and nuevo.match(x) and ant.endswith(TERMINA + (')',)):
            cierra()
        if cur and IND[k] and ant.endswith(TERMINA):
            cierra()
        cur = une(cur, x) if cur else x
        ant = x
        if x.endswith(TERMINA) and len(x) < W * 0.7:
            cierra(); ant = ''
    cierra()
    return out


def junta(*L):
    return re.sub(r'\s+', ' ', ' '.join(x.strip() for x in L)).strip()


def seg(*partes):
    """varias (p, a, b) -> las líneas, una detrás de otra"""
    out = []
    for x in partes:
        out += S(*x)
    return out


def T(*partes, **kw):
    """párrafos del texto continuo que forman las partes (p, a, b)"""
    return [{'p': t} for t in parr(seg(*partes), **kw)]


def LP(*partes, **kw):
    """una lista cuyos elementos son párrafos sin viñeta (cada uno empieza por una marca)"""
    return [{'l': parr(seg(*partes), **kw)}]


def H(t):
    return [{'h': t}]


def C(t):
    return [{'c': t}]


def F(t):
    return [{'f': t}]


def B(titulo, *partes, **kw):
    """un recuadro: sus párrafos"""
    return [{'caja': titulo, 'p': parr(seg(*partes), **kw)}]


def N(t):
    return [{'n': t}]


def DIAGRAMA(p):
    return N('[Diagram: full-page illustration with no caption or text in the PDF, p. %d]' % p)




SEC = []


def seccion(id, n, pags, *B_):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': [b for x in B_ for b in x]})


def sinbalas(L):
    """quita las líneas que son solo una viñeta («•»): el PDF las saca aparte, juntas, al final de la página"""
    out = []
    for x in L:
        if x.strip() != '•':
            out.append(x)
    return out


def T_(L, **kw):
    return [{'p': t} for t in parr(sinbalas(L), **kw)]


def T(*partes, **kw):
    """párrafos del texto continuo que forman las partes (p, a, b)"""
    return T_(seg(*partes), **kw)


def LP(*partes, **kw):
    """una lista cuyos elementos son párrafos sin viñeta (cada uno empieza por una marca)"""
    return [{'l': parr(sinbalas(seg(*partes)), **kw)}]


def H(t):
    return [{'h': t}]


def C(t):
    return [{'c': t}]


def F(t):
    return [{'f': t}]


def FJ(*partes):
    """una fórmula de una o varias líneas -> bloque f"""
    return F(junta(*seg(*partes)))


def B(titulo, *partes, **kw):
    """un recuadro: sus párrafos"""
    return [{'caja': titulo, 'p': parr(sinbalas(seg(*partes)), **kw)}]


def EPI(*partes, **kw):
    """la cita del principio de una sección (recuadro sin título): el texto y, aparte, su autor («— 1 John 3:8»)"""
    return [{'caja': '', 'p': parr(sinbalas(seg(*partes)), brk=('—',), **kw)}]


def N(t):
    return [{'n': t}]


def TABLA(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota:
        d['nota'] = nota
    return [{'tabla': d}]


def junta(*L):
    return re.sub(r'\s+', ' ', ' '.join(x.strip() for x in L)).strip()


STATS = ('Infernal Might:', 'Ranks:', 'Personality Traits:', 'Virtues and Flaws:')


def ORDEN(p, a, b):
    """el bloque de datos de un orden de demonios (Infernal Might, Ranks, Personality Traits…) como lista"""
    return LP((p, a, b), brk=STATS)


def POD(partes, nombres):
    """los poderes de un orden: un párrafo por poder"""
    return T(*partes, brk=tuple(nombres))


def LISTA_LACK(L):
    """la lista de la «Checklist for Roleplaying Demons»: cada elemento acaba en «(lack of …)»"""
    out, cur = [], ''
    for x in sinbalas(L):
        x = x.strip()
        if not x:
            continue
        cur = une(cur, x) if cur else x
        if re.search(r'\(lack of \w+\)$', cur):
            out.append(cur); cur = ''
    assert not cur, cur
    return out


# ---------------------------------------------------------------------------------------------------- Capítulo 2: Sin and Temptation (pp. 20-24)
seccion('b-pecado', 'Qué es el pecado y sus tipos', '20-22',
        H('Chapter Two: Sin and Temptation'),
        T((20, 'In a world where demons might', '=What is Sin?')),
        C('What is Sin?'),
        EPI((20, 'He that committeth sin', 'What causes the stain')),
        T((20, 'What causes the stain', '=Types of Sin')),
        C('Types of Sin'),
        T((20, 'There are two grades', '=Sin and Temptation'), (22, 'character who deals with demons', '=Redemption')))

seccion('b-rasgos', 'Rasgos pecaminosos: los siete pecados y sus virtudes', '21',
        C('Sinful Traits'),
        T((21, 'The desire to sin is one', 'To indicate which type')),
        TABLA('Rasgos de Personalidad de los siete pecados y de las virtudes que se les oponen (p. 21)', ['Trait', 'Negative Traits', 'Opposes', 'Positive Traits'], [
            ['Proud', 'Arrogant, Haughty, Rebellious, Suspicious, Vain', 'Loyal', 'Dedicated, Faithful, Humble, Reliable, Trusting'],
            ['Wrathful', 'Angry, Desperate, Spiteful, Vengeful, Violent', 'Calm', 'Cheerful, Hopeful, Optimistic, Patient, Peaceful'],
            ['Envious', 'Cruel, Gossipy, Gruff, Jealous, Meddlesome', 'Kind', 'Charitable, Compassionate, Forgiving, Generous, Merciful'],
            ['Slothful', 'Cowardly, Cynical, Indecisive, Lazy, Shy', 'Brave', 'Bold, Courageous, Determined, Ready, Zealous'],
            ['Lustful', 'Fanatical, Lecherous, Naïve, Overconfident, Reckless', 'Wise', 'Careful, Cautious, Chaste, Practical, Prudent'],
            ['Greedy', 'Gluttonous, Needy, Self-Indulgent, Sickly, Weak', 'Strong', 'Healthy, Pious, Steady, Temperate, Vigilant'],
            ['Avaricious', 'Ambitious, Corrupt, Cunning, Devious, Manipulative', 'Just', 'Even-handed, Fair, Honest, Honorable, Straightforward']]),
        T((21, 'To indicate which type', None)))

seccion('b-redencion', 'Redención y los tratos con el Diablo', '22',
        C('Redemption'),
        T((22, 'If God is easily offended', '=Infernal')),
        B('Deals with the Devil', (22, 'The Infernal realm goes to great', '=Deals with the Devil')))

seccion('b-influencia', 'Influencia infernal', '22-24',
        C('Infernal Influence'),
        EPI((22, 'Harden not your heart', 'The Infernal realm goes to great')),
        T((23, 'The Infernal realm is bent', 'Infernal Influence: simple die')),
        TABLA('Infernal Influence: simple die + Presence + Leadership (p. 23)', ['Ease Factor', 'Trait Value'],
              [['9', '+1'], ['12', '+2'], ['15', '+3'], ['18', '+4'], ['21', '+5'], ['24', '+6 (maximum)']]),
        T((23, 'This new trait represents', None), (24, 'as most of them are temporary', '=Tarnish')))

seccion('b-mancha', 'Mancha infernal (Tarnish)', '24',
        C('Tarnish'),
        T((24, 'Infernal auras are often places', 'Tarnishing an aura:')),
        FJ((24, 'Tarnishing an aura:', 'A tarnished aura has')),
        T((24, 'A tarnished aura has', '=Gaining Confidence')))

seccion('b-confianza', 'Ganar Confianza por el pecado', '24',
        C('Gaining Confidence through Sin'),
        T((24, 'For the vast majority', '=Personality Flaws')),
        B('Personality Flaws', (24, 'For the purposes of rules', None)))

# ---------------------------------------------------------------------------------------------------- Capítulo 3: The Devil and the Origin of Demons (pp. 25-27)
seccion('b-diablo', 'El Diablo judío, cristiano e islámico', '25-26',
        H('Chapter Three: The Devil and the Origin of Demons'),
        EPI((25, 'And when We said', 'The figure of the Devil')),
        T((25, 'The figure of the Devil', '=The Jewish')),
        C('The Jewish Devil'),
        EPI((25, 'I said: You are gods', 'In Rabbinical Judaism')),
        T((25, 'In Rabbinical Judaism', '=The Christian')),
        C('The Christian Devil'),
        EPI((25, 'So the huge dragon', 'To Christians, Satan')),
        T((25, 'To Christians, Satan', '=The Devil and the Origin'), (26, 'called Lucifer', '=The Islamic')),
        C('The Islamic Devil'),
        EPI((26, 'Say: I seek refuge', 'According to Islamic')),
        T((26, 'According to Islamic', '=The Fall of')))

MASKIM = ('Beelzebub is the', 'Pytho is', 'Belial, Commander', 'Dumah, Chief', 'Semyaza is', 'Meririm, Prince', 'Abaddon, of the', 'Astaroth, Prince', 'Ashmodai and Lilith')
seccion('b-caida', 'La caída de los ángeles y los Electores del Infierno', '26-27',
        C('The Fall of the Angels'),
        T((26, 'Legends from all three major', None), (27, 'Flood, and of how', 'At the head of each of the nine')),
        C('The Electors of Hell'),
        T((27, 'At the head of each of the nine', '=The Electors of Hell'), brk=MASKIM))

# ---------------------------------------------------------------------------------------------------- Capítulo 4: The Infernal Legions (pp. 28-49)
seccion('b-demonios', 'Qué son los demonios', '28',
        H('Chapter Four: The Infernal Legions'),
        EPI((28, 'The whole earth has been', 'This chapter describes')),
        T((28, 'This chapter describes', '=What are')),
        C('What are Demons?'),
        EPI((28, 'Put on God’s armor', 'Demons are creatures native')),
        T((28, 'Demons are creatures native', '=The Spiritual Form')))

seccion('b-formas', 'Forma espiritual y forma física del demonio', '28-29',
        C('The Spiritual Form of a Demon'),
        T((28, 'When demons fell from', '=The Infernal Legions'), (29, 'they are divorced', '=The Physical Form')),
        C('The Physical Form of a Demon'),
        T((29, 'The majority of demons', '=Demonic Traits')))

seccion('b-poder', 'Rasgos demoníacos y Poder Infernal por orden y rango', '29-30',
        C('Demonic Traits'),
        EPI((29, 'For such are false apostles', 'All demons share certain')),
        T((29, 'All demons share certain', 'Updating the Bestiary'), (30, 'creating demons with which', '=Common Demonic Traits')),
        B('Updating the Bestiary', (29, 'Due to the new rules', None)),
        C('Common Demonic Traits'),
        T((30, 'All demons possess at least 1', '=Demonic Might')),
        C('Demonic Might'),
        T((30, 'The Infernal Might of a demon', '=Demonic Reputations')),
        [{'p': junta(*S(30, 'The Infernal Mights of the nine', 'Order Might Range'))}],
        TABLA('Poder Infernal de los nueve órdenes de demonios y frecuencia de cada rango en ellos (p. 30)', ['Order', 'Might Range', 'Masters', 'Lords', 'Dukes', 'Princes'], [
            ['Tempters', '5-20', 'unusual', 'very unusual', 'impossible', 'impossible'],
            ['Accusers', '5-20', 'unusual', 'unusual', 'impossible', 'impossible'],
            ['Furies', '5-20', 'uncommon', 'unusual', 'very unusual', 'impossible'],
            ['Aerial Powers', '5-25', 'uncommon', 'uncommon', 'unusual', 'very unusual'],
            ['Deluders', '5-25', 'uncommon', 'uncommon', 'unusual', 'very unusual'],
            ['Avengers of Evil', '5-25', 'common', 'uncommon', 'unusual', 'very unusual'],
            ['Vessels of Iniquity', '5-30', 'common', 'uncommon', 'unusual', 'unusual'],
            ['Spirits of Deceit', '5-30', 'common', 'common', 'uncommon', 'unusual'],
            ['False Gods', '5-30', 'common', 'common', 'common', 'uncommon']]),
        [{'p': junta(*S(30, 'The additional Might granted', 'Rank Additional'))}],
        TABLA('Poder Infernal que da cada rango y Reputación equivalente (p. 30)', ['Rank', 'Additional Infernal Might', 'Equivalent Reputation Score'], [
            ['Master', '+5', '3'], ['Lord', '+10', '5'], ['Duke', '+15', '7'], ['Prince', '+20', '9']]))


seccion('b-reputacion', 'Reputaciones infernales y Jerarquía', '30-31',
        C('Demonic Reputations'),
        T((30, 'In addition to order and rank', 'The Infernal Mights of the nine'), (31, 'number of routes.', '=Demonic Characteristics')),
        TABLA('Example Infernal Reputations (p. 31)', ['Reputation', 'Example'], [
            ['0 – 1', 'Tempter of Virgins, Demon of Medicinal Herbs, Finder of Lost Objects, Servant of Lilith'],
            ['2 – 3', 'Herald of Prince Astaroth, Baron of the Choir of Potentates, Captain of 7 Hell Legions, Knower of Things Past'],
            ['4 – 5', 'Lucifer’s Secretary, Marquis of the Choir of Ofanim, Count of the Choir of Seraphim, Commander of 31 Legions of Hell, Demon of Sciences'],
            ['6 – 7', 'General of Hell’s Legions, Lucifer’s Standard Bearer, Duke of the Choir of Angels, Co-Signatory of Pacts'],
            ['8 – 9', 'Prime Minister of Hell, King of the North, Prince of the Choir of Thrones, Demon of France']]))

seccion('b-caract', 'Características y Tamaño del demonio', '31',
        C('Demonic Characteristics'),
        T((31, 'Demons have lost the state', 'Demon Physical Characteristics points:')),
        FJ((31, 'Demon Physical Characteristics points:', 'Demon Mental Characteristics points:')),
        FJ((31, 'Demon Mental Characteristics points:', 'Demon Minimum Physical')),
        FJ((31, 'Demon Minimum Physical', 'Demonic Size is determined')),
        T((31, 'Demonic Size is determined', '=Demonic Powers')))

seccion('b-poderes', 'Poderes de todos los demonios: Coagulación, Obsesión y Visión', '31-32',
        C('Demonic Powers'),
        T((31, 'All demons have the following', 'Reputation Example'), (32, 'there is a chink', 'Envisioning, 1 or 5 points'), brk=('Coagulation, ', 'Obsession, ', 'Each demon can inflict')),
        B('Example of Obsession', (32, 'Bartholomew (ArM5', '=Example of Obsession')),
        T((32, 'Envisioning, 1 or 5 points', 'Many (but not all)')))

seccion('b-posesion', 'Posesión', '32-33',
        T((32, 'Many (but not all)', 'Bartholomew (ArM5'), (33, 'questionable actions.', '=Demons and Magic'), brk=('Possession, ',)))

seccion('b-magia', 'Los demonios y la magia', '33',
        C('Demons and Magic'),
        T((33, 'Hermetic magic cannot pierce', '=Demonic Weaknesses')))

WEAK = ('Abhorrent Material/Circumstance:', 'Compulsiveness:', 'Ordering:', 'Protected Group:', 'Running Water:', 'Vulnerability:')
seccion('b-debilidades', 'Debilidades demoníacas y limitaciones religiosas', '33-34',
        C('Demonic Weaknesses'),
        T((33, 'All demons are vulnerable', None), (34, 'her prayers (such as', 'Abhorrent Material/Circumstance:')),
        LP((34, 'Abhorrent Material/Circumstance:', '=True Names'), brk=WEAK),
        B('Religious Limitations on Demons', (34, 'In Christian lands, all demons', None)))

seccion('b-nombres', 'Nombres verdaderos', '34-35',
        C('True Names'),
        T((34, 'Demons, like angels', '=Religious Limitations'), (35, 'the True Names of demons', 'Example: Moratamis')),
        T((35, 'Example: Moratamis', 'Some magi who')),
        T((35, 'Some magi who', '=Demons and Free Will')))

seccion('b-voluntad', 'Libre albedrío, auras y regiones', '35-36',
        C('Demons and Free Will'),
        T((35, 'All demons possess free will', '=Demons, Auras, and Regiones')),
        C('Demons, Auras, and Regiones'),
        T((35, 'A demon’s Might Pool usually', None), (36, 'all Might is restored', 'Number of hours to restore')),
        FJ((36, 'Number of hours to restore', 'Might Points restored per hour')),
        FJ((36, 'Might Points restored per hour', 'Thus, a demon with')),
        T((36, 'Thus, a demon with', '=The Infernal')))

ORDENES_NOM = ('False Gods:', 'Spirits of Deceit:', 'Vessels of Iniquity:', 'Avengers of Evil:', 'Deluders:', 'Aerial Powers:', 'Furies:', 'Accusers:', 'Tempters:')
seccion('b-jerarquia', 'La jerarquía infernal: los nueve órdenes y los fantasmas infernales', '36-37',
        C('The Infernal Hierarchy'),
        EPI((36, 'Disgrace upon you, Azazel', 'Some scholars divide')),
        T((36, 'Some scholars divide', 'Each of the nine orders described'), (37, 'or orders which have different', '=False Gods')),
        B('The Demonic Orders', (36, 'Each of the nine orders described', 'The Demonic Orders'), brk=ORDENES_NOM),
        [{'caja': 'Infernal Ghosts', 'p': parr(seg((36, 'Sometimes, when a human', '=Story'))) + ['Story'] + parr(seg((36, 'A wicked enemy defeated', None)))}])

# ---- los nueve órdenes
seccion('b-dioses', 'Falsos Dioses', '37',
        C('False Gods'),
        EPI((37, 'Then the Devil took Jesus', 'The False Gods usurp')),
        T((37, 'The False Gods usurp', 'Infernal Might: not more than 30')),
        ORDEN(37, 'Infernal Might: not more than 30', '=Powers'),
        C('Powers'),
        POD([(37, 'Shroud the Stench of the Pit', '=Stories')], ['Shroud the Stench', 'The Wealth of Nations,', 'His Master’s Voice,']),
        C('Stories'),
        [{'l': [x[2:] if x.startswith('• ') else x for x in LP((37, '• False Gods love to gather', '=False Gods'), nuevo=re.compile(r'^• '), W=1)[0]['l']]}])

seccion('b-engano', 'Espíritus del Engaño', '38',
        C('Spirits of Deceit'),
        EPI((38, '... And the spirit said', 'The Spirits of Deceit are the')),
        T((38, 'The Spirits of Deceit are the', 'Infernal Might: not more than 30')),
        ORDEN(38, 'Infernal Might: not more than 30', '=Powers'),
        C('Powers'),
        POD([(38, 'Change Form, 0 points', '=Stories')], ['Change Form,', 'Trust of the Innocent,', 'Forked Tongue of the Serpent,', 'The Serpent’s Oracle,']),
        C('Stories'),
        LP((38, 'The youngest son of a nobleman', '=Spirits of Deceit'), brk=('A member of this Order',)))

seccion('b-vasos', 'Vasos de Iniquidad', '39',
        C('Vessels of Iniquity'),
        EPI((39, 'Simeon and Levi are brethren', 'The Vessels of Iniquity are the')),
        T((39, 'The Vessels of Iniquity are the', '=Avengers of Evil')),
        ORDEN(39, 'Infernal Might: not more than 30', '=Powers'),
        C('Powers'),
        POD([(39, 'Form of Wickedness, 1 point', '=Story')], ['Form of Wickedness,', 'Form of Man,', 'Contagious Obsession,']),
        C('Story'),
        T((39, 'An outbreak of apparent', '=Vessels of Iniquity')))

seccion('b-vengadores', 'Vengadores del Mal', '39-40',
        C('Avengers of Evil'),
        EPI((39, 'No doom is ever executed', 'The Avengers of Evil also call')),
        T((39, 'The Avengers of Evil also call', 'Infernal Might: not more than 30'), (40, 'hand before mortal death', 'Infernal Might: not more than 25')),
        ORDEN(40, 'Infernal Might: not more than 25', '=Powers'),
        C('Powers'),
        T((40, 'Punish the Sinner, 5 points', '=Story')),
        C('Story'),
        T((40, 'A character is singled out', '=Avengers of Evil')),
        B('Demons of God or Infernal Angels?', (40, 'Two orders of demons', 'Demons of God or Infernal Angels?')),
        B('The Five Angels of Punishment', (40, 'The Midrash Tehillin', None)))

seccion('b-enganadores', 'Engañadores', '41',
        C('Deluders'),
        EPI((41, 'This second beast', 'The Deluders (unlike')),
        T((41, 'The Deluders (unlike', 'Infernal Might: not more than 25')),
        ORDEN(41, 'Infernal Might: not more than 25', '=Powers'),
        C('Powers'),
        POD([(41, 'Delusion, 1 or 5 points', '=Story')], ['Delusion,', 'Duplicate the Magi’s']),
        C('Story'),
        T((41, 'A Deluder is revealed', '=Deluders')))

seccion('b-potencias', 'Potencias aéreas', '41-42',
        C('Aerial Powers'),
        EPI((42, 'And after these things I saw', 'Aerial Powers take the form')),
        T((42, 'Aerial Powers take the form', '=Furies')),
        B('Michael Psellos', (41, 'A Byzantine philosopher', '=Michael Psellos')),
        ORDEN(42, 'Infernal Might: not more than 25', '=Powers'),
        C('Powers'),
        POD([(42, 'Elemental Control;', '=Stories')], ['Elemental Control;', 'Recalcitrance,']),
        C('Stories'),
        LP((42, 'As a massive storm threatens', '=Aerial Powers'), brk=('A diabolist master',)))

seccion('b-furias', 'Furias', '42-43',
        C('Furies'),
        EPI((42, 'Frowardness is in his heart', 'The seventh order')),
        T((42, 'The seventh order', 'Infernal Might: not more than 25'), (43, 'Fitting their nature', '=Accusers')),
        ORDEN(42, 'Infernal Might: not more than 20', '=Powers'),
        C('Powers'),
        POD([(42, 'Waxing Tide of Humors', '=Story')], ['Waxing Tide', 'Beserker Rage,', 'Endurance of the Enraged,']),
        C('Story'),
        T((42, 'A child who is Gifted', '=Furies')))

seccion('b-acusadores', 'Acusadores', '43',
        C('Accusers'),
        EPI((43, 'And I heard a loud voice', 'Like the Avengers of Evil')),
        T((43, 'Like the Avengers of Evil, these', '=Tempters & Evil Spirits')),
        ORDEN(43, 'Infernal Might: not more than 20', '=Powers'),
        C('Powers'),
        POD([(43, 'Betrayal of the Heart', '=Story')], ['Betrayal of the Heart,', 'Whispers Behind the Back,']),
        C('Story'),
        T((43, 'The sinful acts of a magus', '=Accusers')))

seccion('b-tentadores', 'Tentadores y espíritus malignos', '43-44',
        C('Tempters & Evil Spirits'),
        EPI((43, 'And lead us not into temptation', 'The ninth order is the largest')),
        T((43, 'The ninth order is the largest', 'Infernal Might: not more than 20'), (44, 'of the leopard.', '=Using Demons')),
        ORDEN(43, ('Infernal Might: not more than 20', 2), '=Powers'),
        C('Powers'),
        T((43, 'None specific to the order', '=Stories')),
        C('Stories'),
        LP((43, 'A personal Tempter may feign', '=Tempters & Evil Spirits'), brk=('A terrible disease',)))


seccion('b-saga', 'Usar demonios en tu saga: una vida sin virtud (fe, esperanza y caridad)', '44-45',
        C('Using Demons in Your Saga'),
        EPI((44, 'Lest Satan should get', 'The psychology of demons')),
        T((44, 'The psychology of demons', '=A Life Lacking')),
        C('A Life Lacking in Virtue'),
        EPI((44, 'The Devil and the other demons', 'Human morality can be')),
        T((44, 'Human morality can be', None), (45, 'to remain for the duration', '=Without Faith')),
        C('Without Faith'),
        T((45, 'Faith is the capacity', '=Without Hope')),
        C('Without Hope'),
        T((45, 'Hope is both a belief', '=Without Charity')),
        C('Without Charity'),
        T((45, 'The virtue of charity grants', '=Without Prudence')))

CHECK = {'caja': 'Checklist for Roleplaying Demons', 'p': (
    parr(seg((46, 'No demon can do the following:', 'Admit its faults')), W=999)
    + ['• ' + x for x in LISTA_LACK(seg((46, 'Admit its faults', 'Most demons cannot do')))]
    + parr(seg((46, 'Most demons cannot do the following', 'Act with forethought')), W=999)
    + ['• ' + x for x in LISTA_LACK(seg((46, 'Act with forethought', 'Some demons can simulate')))]
    + parr(sinbalas(seg((46, 'Some demons can simulate', '=•'))), W=999))}
seccion('b-saga2', 'Sin prudencia, justicia, fortaleza ni templanza (y la lista para interpretar demonios)', '45-47',
        C('Without Prudence'),
        T((45, 'A lack of prudence means', None), (46, 'and they do not learn', '=Without Justice')),
        C('Without Justice'),
        T((46, 'Justice is the virtue', '=Without Fortitude')),
        C('Without Fortitude'),
        T((46, 'The key gifts of the virtue', 'No demon can do the following:'), (47, 'goals. Unfortunately', '=Without Temperance')),
        C('Without Temperance'),
        T((47, 'Due to the fact that demons lack', '=Human Assistance')),
        [CHECK])

HUMANA = ('A noble’s aged counselor', 'A demon ensures the promotion', 'A False God gathers', 'A demon uses two corrupted', 'A demon employs mercenaries')
seccion('b-ayuda', 'Ayuda humana', '47',
        C('Human Assistance'),
        T((47, 'As has been made clear', '=The Role of Demons')),
        [{'caja': 'Story Seeds: Human Assistance', 'p': ['• ' + x for x in parr(sinbalas(seg((47, 'A noble’s aged counselor', '=Story Seeds: Human Assistance'))), brk=HUMANA)]}])

seccion('b-papel', 'El papel de los demonios: destructores, engañadores y corruptores', '47-48',
        C('The Role of Demons'),
        T((47, 'The powers of Hell have one goal', 'A noble’s aged counselor'), (48, 'There are three major ways', '=Demons as Destroyers')),
        C('Demons as Destroyers'),
        T((48, 'The simplest and least complicated', '=Demons as Deceivers')),
        C('Demons as Deceivers'),
        T((48, 'The Deceivers are those demons', '=Demons as Corrupters')),
        C('Demons as Corrupters'),
        T((48, 'The Corrupters are those demons', None)))

# ---------------------------------------------------------------------------------------------------- Directorio de demonios (p. 49)
FILA = re.compile(r'^(?P<n>.+?) (?P<m>\d+|varies) (?P<o>Accusers|Aerial Powers|Avengers of Evil|Deluders|False Gods|Furies, Accusers, or Tempters|Furies|Spirits of Deceit|Tempters|Vessels of Iniquity) '
                  r'(?P<f>.+?) (?P<r>Corrupter \(Chapter 5\)|Deceiver \(Chapter 6\)|Destroyer \(Chapter 7\)|—)$')
DIR = []
for x in S(49, 'Adramelech, King of Fire', 'Xaphan, Forge-man of Hell') + S(49, 'Xaphan, Forge-man of Hell'):
    x = x.strip()
    if not x or x == 'A Directory of Demons' or re.fullmatch(r'\d+', x):
        continue
    m = FILA.match(x)
    assert m, x
    DIR.append([m['n'], m['m'], m['o'], m['f'], m['r']])
assert len(DIR) == 55, len(DIR)
seccion('b-directorio', 'Directorio de demonios', '49',
        H('A Directory of Demons'),
        TABLA('A Directory of Demons (p. 49)', ['Name', 'Might', 'Order', 'Family', 'Role'], DIR,
              'Las erratas del libro se copian: «Architechus» (la ficha del Bestiario es Architectus) y el Poder Infernal 20 de Ataf (su ficha, p. 59, dice 15).'))


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1).replace('\n', '\r\n') + '\r\n')
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    if os.environ.get('RI_DEBUG'):
        print('guiones:'); [print('  ', a, b) for a, b in HIFEN]


if __name__ == '__main__':
    main()
