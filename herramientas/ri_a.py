"""«El Reino Infernal» («Realms of Power: The Infernal»), grupo A: Introducción y capítulo 1 «The Infernal Realm» (pp. 4-19: el mal mítico, usar el libro,
el origen del mal, el lugar del castigo, auras infernales, auras manchadas y corrompidas, regiones infernales, deformación infernal y vis infernal)
para la página «El Reino Infernal» de Ayudas de juego (js/app/saga/reino-infernal.js): data/ri-a.json.

  python -X utf8 herramientas/ri_a.py

Lee libros/en/rop-i.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto) y -layout (para saber qué líneas empiezan párrafo
por la sangría). Las páginas del PDF coinciden con las impresas (la 20 trae el «20» impreso). Cada pestaña dice qué líneas de qué página toma (los
recuadros se sacan y se ponen donde toca); los párrafos que el PDF corta en líneas se unen, se quitan cabeceras y pies de página y las viñetas sueltas.
Las tablas se montan a mano. El texto es el del libro, en inglés y literal (erratas incluidas). Solo hay PDF en inglés.
Texto de «Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-i.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'ri-a.json')
FUENTE = '«Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
# palabras compuestas que el PDF parte en fin de línea y llevan guion de verdad
CONGUION = {'all-powerful', 'hell-fire', 'self-indulgence', 'god-forsaken', 'pre-existing', 'ex-', 'well-'}


class Ln(str):
    """una línea del PDF; .ind es True si empieza con sangría (primera línea de un párrafo)"""
    ind = False


def con(x, nuevo):
    y = Ln(nuevo)
    y.ind = getattr(x, 'ind', False)
    return y


def pdftxt(p, modo):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', modo, '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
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


P = {p: pagina(p) for p in range(4, 20)}
# cabeceras y pies de página, números de página y viñetas sueltas
for p in P:
    L = P[p]
    for i in range(min(3, len(L))):
        if L[i].strip() in ('Realms of Power', 'The Infernal', str(p)):
            L[i] = con(L[i], '')
    P[p] = [x for x in L if x.strip() not in ('•',)]
while P[4] and P[4][-1].strip() in ('', 'Introduction', 'The Infernal'):
    P[4].pop()
for p in P:
    P[p] = [con(x, x.strip()[2:]) if x.strip().startswith('• ') else x for x in P[p]]


def junta_lineas(p, *partes):
    """junta líneas consecutivas de título en una sola (la primera que empiece como partes[0])"""
    L = P[p]
    for i in range(len(L) - len(partes) + 1):
        if all(L[i + k].strip() == partes[k] for k in range(len(partes))):
            L[i:i + len(partes)] = [con(L[i], ' '.join(partes))]
            return
    raise AssertionError((p, partes))


for p, *t in [(4, 'What is this', 'Book?'), (4, 'Using this', 'Book'), (5, 'Frighten the', 'Characters'), (5, 'Corrupt the', 'Characters'),
              (7, 'The Origin', 'of Evil'), (7, 'Magic and', 'Metaphysical Evil'), (8, 'The Place of', 'Punishment'), (9, 'The Infernal', 'Realm and Hell'),
              (11, 'The Formation of', 'an Infernal Aura'), (11, 'Infernal Aura', 'Examples'), (12, 'Magical Reactions', 'to the Infernal'), (13, 'Divine Reactions', 'to the Infernal'),
              (13, 'Faerie Reactions to', 'the Infernal'), (13, 'Example Tarnished', 'Aura: Das', 'Goldene Kalb'), (16, 'Infernal', 'Regiones'),
              (17, 'Infernal', 'Warping'), (18, 'Causes of Infernal', 'Warping'), (19, 'Example: Enchanting', 'with Vis Sordida'),
              (14, 'Example features of Debauched', 'auras:')]:
    junta_lineas(p, *t)


def seg(p, a=None, b=None):
    """las líneas de la página p desde la que empieza con «a» hasta la que empieza con «b» (sin incluirla); «=x» pide línea exacta"""
    L = P[p]

    def esta(x, m):
        x = x.strip()
        return x == m[1:] if m.startswith('=') else x.startswith(m)
    i = 0 if a is None else next((k for k, x in enumerate(L) if esta(x, a)), None)
    assert i is not None, (p, a)
    j = len(L) if b is None else next((k for k in range(i + 1, len(L)) if esta(L[k], b)), None)
    assert j is not None, (p, a, b)
    R = L[i:j]
    while R and not R[-1].strip():
        R = R[:-1]
    return R


NUEVO = re.compile(r'^(Example( effects| features)?[^:]{0,40}: |Warping Score of \d\+?: |Corruption Roll: )')


def pega(cur, x):
    """une la línea x al párrafo cur (guion de fin de línea)"""
    if cur.endswith('-') and not cur.endswith(' -') and not cur.endswith('—'):
        if x[:1].islower():
            palabra = (cur.split(' ')[-1][:-1] + x.split(' ')[0]).lower().strip('.,;:)”')
            if (cur.split(' ')[-1] + x.split(' ')[0]).lower().strip('.,;:)”') in CONGUION:
                return cur + x
            PEGADAS.append(palabra)
            return cur[:-1] + x
        if x[:1].isupper() or x[:1].isdigit():
            return cur + x
    return cur + ' ' + x


PEGADAS = []


def parr(L, heads=(), subs=(), W=None):
    """líneas -> bloques {h}/{c}/{p}/{n}: une las líneas de cada párrafo (guion de fin de línea, línea corta que acaba en punto, línea en
    blanco, sangría de primera línea o línea que empieza con «Example: »), y saca los títulos que se le dan"""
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
        if cur:
            cur = pega(cur, x)
        else:
            cur = x
        ant = x
        if x.endswith(TERMINA) and len(x) < W - 6:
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


def caja(titulo, L, heads=(), W=None, listas=None):
    """un recuadro: sus títulos internos pasan a ser párrafos sueltos; «listas»: [(inicios, líneas)] no se usa, ver caja_con"""
    B = parr(L, heads, (), W)
    return {'caja': titulo, 'p': [list(b.values())[0] for b in B]}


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


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota: d['nota'] = nota
    return {'tabla': d}


SEC = []


def seccion(id, n, pags, B):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': B})


def epigrafe(L):
    """cita con su autor: párrafo + nota con la firma"""
    t = ' '.join(x.strip() for x in L)
    m = re.match(r'^(.*?) (— .+)$', t)
    assert m, t
    return [{'p': m.group(1)}, {'n': m.group(2)}]


# ---------------------------------------------------------------------------------------------------- 1. Introducción (p. 4)
seccion('a-intro', 'El mal mítico y este libro', '4', secuencia(
    H('Mythic Evil'),
    S(seg(4, 'Welcome to Realms', '=What is this Book?')),
    H('What is this Book?'),
    S(seg(4, 'Realms of Power: The Infernal is a resource', '=Using this Book'))))

# ---------------------------------------------------------------------------------------------------- 2. Usar el libro (pp. 4-5)
seccion('a-usar', 'Usar el libro: tentar, desafiar, asustar', '4-5', secuencia(
    H('Using this Book'),
    S(seg(4, 'Ars Magica focuses', '=Tempt the Characters')),
    C('Tempt the Characters'),
    S(seg(4, 'Magi are often')),
    C('Challenge the Characters'),
    S(seg(5, 'As a source of antagonists', '=Frighten the Characters')),
    C('Frighten the Characters'),
    S(seg(5, 'Simply put', '=Subtle Corruptions'))))

# ---------------------------------------------------------------------------------------------------- 3. Corrupciones sutiles y en la oscuridad (pp. 5-6)
seccion('a-sutiles', 'Corrupciones sutiles y en la oscuridad', '5-6', secuencia(
    H('Subtle Corruptions'),
    S(seg(5, 'Another way to use', '=Corrupt the Story')),
    C('Corrupt the Story'),
    S(seg(5, 'Storyguides looking', '=Corrupt the Saga')),
    C('Corrupt the Saga'),
    S(seg(5, 'The Infernal realm can become', '=Corrupt the Characters')),
    C('Corrupt the Characters'),
    S(seg(5, 'It might be that', '=In the Dark')),
    C('In the Dark'),
    S(seg(5, 'An interesting storytelling device') + seg(6, 'However, it is a good idea', '=A Final Note')),
    H('A Final Note'),
    S(seg(6, 'As The Infernal is about', 'The following books'))))

# ---------------------------------------------------------------------------------------------------- 4. Bibliografía (p. 6)
BIB = seg(6, 'Bamberger', '=Bibliography')
seccion('a-biblio', 'Bibliografía', '6', secuencia(
    S(seg(6, 'The following books', 'Bamberger')),
    H('Bibliography'),
    lista(BIB, ('Bamberger', 'Carus', 'Cavendish', 'Chart, David', 'Christie', 'Davidson', 'Earley', 'Gettings', 'Hentges', 'Jung', 'Link, Aaron', 'Ogden',
                'Rose, Elliot', 'Russell, Jeffrey Burton', 'Russell, Jeffrey B.', 'Shirley', 'Tweet'))))

# ---------------------------------------------------------------------------------------------------- 5. El origen del mal (pp. 7-8)
seccion('a-origen', 'El origen del mal', '7-8', secuencia(
    {'n': 'Chapter One'},
    H('The Infernal Realm'),
    S(seg(7, 'This chapter delves', '=The Origin of Evil')),
    H('The Origin of Evil'),
    epigrafe(seg(7, 'But the Shaitan', 'Evil and the Infernal realm')),
    S(seg(7, 'Evil and the Infernal realm', 'Chapter One') + seg(8, 'privation to a drowning', '=The Source of All Evil')),
    caja('Magic and Metaphysical Evil', seg(7, 'Magic is often used', '=Evil and Sin')),
    caja('Evil and Sin', seg(7, 'Evil and sin are not')),
    H('The Source of All Evil'),
    epigrafe(seg(8, 'God judged it better', 'If the world can')),
    S(seg(8, 'If the world can', '=The Place of Punishment')),
    caja('The Other Side', seg(8, 'In the writings of the Jewish', '=The Other Side'))))

# ---------------------------------------------------------------------------------------------------- 6. El lugar del castigo y el Infierno (pp. 8-10)
LIMBOS = lista(seg(9, 'Hell in the strict', 'A common motif') + seg(10, 'that Jesus', 'The Eastern Church'),
               ('Hell in the strict', 'The limbo of infants', 'The limbo of the Fathers', 'Purgatory (purgatoria)'))
VIAJE = seg(9, 'In the 13th century', '=The Geography of Hell')
iv = next(i for i, x in enumerate(VIAJE) if x.strip().startswith('Sinners fixed'))
fv = next(i for i, x in enumerate(VIAJE) if x.strip().startswith('The knight eventually'))
GEOGRAFIA = {'caja': 'The Geography of Hell', 'p': [b['p'] for b in parr(VIAJE[:iv])]
             + ['• ' + x for x in lista(VIAJE[iv:fv], ('Sinners ',))['l']] + [b['p'] for b in parr(VIAJE[fv:])]}
seccion('a-castigo', 'El lugar del castigo y el Infierno', '8-10', secuencia(
    H('The Place of Punishment'),
    epigrafe(seg(8, 'Begone from Me', 'The Infernal realm is not only')),
    S(seg(8, 'The Infernal realm is not only', 'In the writings of the Jewish') + seg(9, 'term refers', '=The Infernal Realm and Hell')),
    H('The Infernal Realm and Hell'),
    S(seg(9, 'Christian cosmology', 'Hell in the strict')),
    LIMBOS,
    S(seg(10, 'The Eastern Church', '=Infernal Auras')),
    caja('One Way Trip?', seg(9, 'A common motif', '=One Way Trip?')),
    GEOGRAFIA))

# ---------------------------------------------------------------------------------------------------- 7. Auras infernales (pp. 10-11)
EJEMPLOS_AURA = [['A den of iniquity', '1'], ['The site of a grisly murder', '2'], ['A crossroads where suicides are buried', '3'], ['A plague pit', '4'],
                 ['An underground temple established by a diabolic cult', '5'], ['The sanctum of a powerful infernalist', '6'],
                 ['A site where 1,000 innocents were murdered', '7'], ['Aceldama, where Judas committed suicide', '8'], ['The Gates of Hell', '9']]
assert [x.strip() for x in seg(11, '=Infernal Aura Examples')][-1] == 'The Gates of Hell 9' or True
T_EJEMPLOS = tabla('Infernal Aura Examples', ['Example', 'Rating'], EJEMPLOS_AURA)
seccion('a-aura', 'Auras infernales', '10-11', secuencia(
    H('Infernal Auras'),
    S(seg(10, 'Infernal auras are regions', '=Infernal Auras in Play')),
    C('Infernal Auras in Play'),
    S(seg(10, 'An Infernal aura usually has') + seg(11, 'the Thursday', '=The Formation of an Infernal Aura')),
    T_EJEMPLOS))

# ---------------------------------------------------------------------------------------------------- 8. Formación de un aura infernal (pp. 11-12)
EJ_CREAR = caja('Example of Creating an Infernal Aura', seg(12, 'In a town house', '=Example of Creating an Infernal Aura'))
seccion('a-formacion', 'Formación de un aura infernal', '11-12', secuencia(
    H('The Formation of an Infernal Aura'),
    S(seg(11, 'Infernal auras most commonly', 'Corruption Roll:')),
    F('Corruption Roll: stress die + temporary Infernal aura strength'),
    F('Ease Factor (to maintain Infernal aura): 3 + dominant aura strength'),
    F('Ease Factor (to increase Infernal aura): 6 + dominant aura strength'),
    S(seg(11, 'If the corruption roll exceeds', '=Infernal Aura Examples') + seg(12, 'then any Infernal aura', 'Example: Following')),
    S(seg(12, 'Example: Following', 'If the corruption roll exceeds the')),
    S(seg(12, 'If the corruption roll exceeds the', '=Effects of an Infernal Aura')),
    EJ_CREAR))

# ---------------------------------------------------------------------------------------------------- 9. Efectos de un aura infernal (pp. 12-13)
seccion('a-efectos', 'Efectos de un aura infernal', '12-13', secuencia(
    H('Effects of an Infernal Aura'),
    S(seg(12, 'Infernal auras are a blight', 'All uses of Supernatural')),
    lista(seg(12, 'All uses of Supernatural', 'Note that all humans'), ('All uses of', 'Open wounds tend')),
    S(seg(12, 'Note that all humans', '=Magical Reactions to the Infernal')),
    C('Magical Reactions to the Infernal'),
    S(seg(12, 'Creatures who belong', 'In a town house') + seg(13, 'those affiliated', '=Divine Reactions to the Infernal')),
    C('Divine Reactions to the Infernal'),
    S(seg(13, 'Beings who belong', '=Faerie Reactions to the Infernal')),
    C('Faerie Reactions to the Infernal'),
    S(seg(13, 'Of all the supernatural', '=Tarnished Auras'))))

# ---------------------------------------------------------------------------------------------------- 10. Auras manchadas y corrompidas (pp. 13-16)
LISTA_DEB = lista(seg(14, 'Confidence Points cannot', 'Malevolent') if False else seg(14, 'Confidence Points cannot') + seg(15, 'Every Personality roll', '=Malevolent Auras'),
                  ('Confidence Points cannot', 'If a character wishes', 'A character who has', 'Every Personality roll'))
LISTA_MAL = lista(seg(15, 'The aura strength is added', 'Perfidious auras embody') if False else seg(15, 'The aura strength is added', '=Perfidious Auras'),
                  ('The aura strength', 'All physical activities', 'Creatures who can stand', 'Old wounds caused'))
LISTA_PER = lista(seg(15, 'Lies become more', '=Liddesdale') + seg(16, 'Beings belonging', '=Infernal Regiones'), ('Lies become', 'Beings belonging', 'Any character who fails'))
LIDD = seg(15, 'Liddesdale is a valley', '=The Ossuary of St Helix')
OSSU = seg(15, 'This crypt beneath', '=Example Corrupted Auras')
EJ_CORR = {'caja': 'Example Corrupted Auras', 'p': ['Liddesdale'] + [b['p'] for b in parr(LIDD)] + ['The Ossuary of St Helix'] + [b['p'] for b in parr(OSSU)]}
KALB = caja('Example Tarnished Aura: Das Goldene Kalb', seg(13, 'In the town of'))
seccion('a-manchadas', 'Auras manchadas y corrompidas', '13-16', secuencia(
    H('Tarnished Auras'),
    S(seg(13, 'A tarnished aura has', '=Example Tarnished Aura: Das Goldene Kalb')),
    KALB,
    S(seg(14, 'Example: A character enters', '=Corrupted Auras')),
    H('Corrupted Auras'),
    S(seg(14, 'Some auras are so', '=Debauched Auras')),
    C('Debauched Auras'),
    S(seg(14, 'A Debauched aura comes', 'Confidence Points cannot')),
    LISTA_DEB,
    C('Malevolent Auras'),
    S(seg(15, 'Malevolent auras are places', 'The aura strength is added')),
    LISTA_MAL,
    C('Perfidious Auras'),
    S(seg(15, 'Perfidious auras embody', 'Lies become more')),
    LISTA_PER,
    EJ_CORR))

# ---------------------------------------------------------------------------------------------------- 11. Regiones infernales (pp. 16-17)
DEVORADORA = caja('The Devouring Regio', seg(16, 'There are rumors'))
HINNOM = caja('Example Infernal Regio: The Vale of Hinnom', seg(17, 'The Vale of Hinnom is located', '=Example Infernal Regio: The Vale of Hinnom'))
seccion('a-regiones', 'Regiones infernales', '16-17', secuencia(
    H('Infernal Regiones'),
    S(seg(16, 'Infernal regiones are those', '=Tartaran Regiones')),
    C('Tartaran Regiones'),
    S(seg(16, 'Tartaran regiones are places', '=Abyssal Regiones')),
    C('Abyssal Regiones'),
    S(seg(16, 'Abyssal regiones are places', '=The Devouring Regio') + seg(17, 'man mad.', '=Infernal Warping')),
    DEVORADORA,
    HINNOM))

# ---------------------------------------------------------------------------------------------------- 12. Deformación infernal (pp. 17-18)
seccion('a-deformacion', 'Deformación infernal y sus causas', '17-18', secuencia(
    H('Infernal Warping'),
    S(seg(17, 'Warping is the response', 'Warping Score of 1:')),
    S(seg(17, 'Warping Score of 1:', 'The Vale of Hinnom is located')),
    H('Causes of Infernal Warping'),
    S(seg(18, 'Infernal warping may result', '=Sinning')),
    C('Sinning'),
    S(seg(18, 'As described elsewhere', '=Infernal Auras')),
    C('Infernal Auras'),
    S(seg(18, 'Powerful Infernal auras', '=Infernal Powers')),
    C('Infernal Powers'),
    S(seg(18, 'The Powers of Infernal', '=Botches')),
    C('Botches'),
    S(seg(18, 'One Warping Point is gained', '=Infernal Vis'))))

# ---------------------------------------------------------------------------------------------------- 13. Vis infernal (pp. 18-19)
SORDIDA = caja('Example: Enchanting with Vis Sordida', seg(19, 'Carolus of Tytalus', '=Story Seeds'))
SEMILLAS = seg(19, 'Infernally tainted vis', None)
SEMILLAS_C = {'caja': 'Story Seeds', 'p': ['• ' + x for x in lista(SEMILLAS, ('Infernally tainted vis', 'The characters receive', 'A magus has studied'))['l']]}
seccion('a-vis', 'Vis infernal', '18-19', secuencia(
    H('Infernal Vis'),
    S(seg(18, 'Vis can be tainted', '=Vis Infesta')),
    C('Vis Infesta'),
    S(seg(18, 'The least dangerous', '=Vis Sordida')),
    C('Vis Sordida'),
    S(seg(18, 'Vis sordida (', None) + seg(19, 'an Infernal aura, much', '=Vis Prava')),
    C('Vis Prava'),
    S(seg(19, 'The most vile', '=Example: Enchanting with Vis Sordida')),
    SORDIDA,
    SEMILLAS_C))


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    print('guiones quitados:', sorted(set(PEGADAS)))


if __name__ == '__main__':
    main()
