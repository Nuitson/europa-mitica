"""«Realms of Power: The Infernal», grupo F (cap. 13 «Infernal Traditions», impreso pp. 126-143; PDF = impreso): data/ri-f.json.

  python -X utf8 herramientas/ri_f.py [--lista [-t]]

Lee libros/en/rop-i.pdf con pdftotext -raw (el orden de lectura limpio), página a página. El texto es el del libro, en inglés y con sus erratas («Abilties»,
«Pyschomachia»…); solo se arreglan los cortes de línea, los guiones de fin de línea y las cabeceras. En este libro el título de un recuadro sale unas veces
antes y otras después de su texto: cada tramo se pide por su primera y su última línea (ver TABS). Los párrafos se separan donde la línea anterior acaba en
punto y es más corta que el ancho de la columna; los recuadros de columna estrecha (los que se ciñen a la ilustración) llevan sus cortes a mano. La tabla de
los siete sellos (p. 128) se monta a mano. La p. 143 son los créditos: se toman, el resto del final del libro no tiene nada más.
Texto de «Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'rop-i.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'ri-f.json')
FUENTE = '«Realms of Power: The Infernal» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)'
GUIONES = []
# el guion de fin de línea: pdftotext en su modo normal ya decide si «infer-/nalists» lleva guion («infernalists») o es una compuesta que se parte en el guion
# («devil-/worship», «day-to-/day»); se toma de ahí: si la compuesta con guion sale en esa extracción, se conserva; si no, se quita
_ORACULO = None
def oraculo():
    global _ORACULO
    if _ORACULO is None:
        t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '126', '-l', '143', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
        _ORACULO = set(w.strip('.,;:?!“”‘’()[]—').lower() for w in t.split())
    return _ORACULO
# compuestas que se parten en un guion de verdad y pdftotext junta mal («longserving», «day-today»): se conserva el guion
CONSERVA = {'long-serving', 'dah-vee-doo-id-as', 'day-to-day', 'bean-crops'}
_pags = {}

def pagina(n):
    """las líneas de la página n (sin número ni cabecera)"""
    if n not in _pags:
        t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-raw', '-f', str(n), '-l', str(n), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
        L = [l.strip() for l in t.replace('\x0c', '').split('\n') if l.strip()]
        assert L[0] == str(n), (n, L[0])
        L = L[1:]
        if L and L[0] in ('The Infernal', 'Realms of Power'): L = L[1:]
        if n == 143: L = [l for l in L if l not in ('Contributors', 'The Infernal')]
        _pags[n] = [(l, n) for l in L]
    return _pags[n]

_lay = {}
def sangria(l, n):
    """la columna (en la extracción -layout) donde empieza la línea `l` de la página n; None si no se encuentra una sola vez"""
    if n not in _lay:
        t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-layout', '-f', str(n), '-l', str(n), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
        _lay[n] = t.split('\n')
    clave = l[:16]
    hit = [x.index(clave) for x in _lay[n] if clave in x]
    return hit[0] if len(hit) == 1 else None

def casa(l, m):
    return l == m[:-1] if m.endswith('$') else l.startswith(m)       # «$» al final: la línea entera

def tramo(n, ini, fin=None):
    """las líneas (texto, página) de la página n desde la que casa con `ini` hasta la que casa con `fin` (sin ella)"""
    L = pagina(n)
    a = next((i for i, l in enumerate(L) if casa(l[0], ini)), None)
    if a is None: raise SystemExit('p. %d: no encuentro el inicio %r' % (n, ini))
    b = next((i for i, l in enumerate(L) if i > a and casa(l[0], fin)), None) if fin else len(L)
    if b is None: raise SystemExit('p. %d: no encuentro el final %r' % (n, fin))
    return L[a:b]

def flujo(L):
    """une las líneas en un solo texto: quita el guion de fin de línea (salvo en las compuestas de CONSERVA o que pdftotext deja con guion)"""
    cur = ''
    for l in L:
        l = l[0] if isinstance(l, tuple) else l
        if not cur: cur = l; continue
        if cur.endswith('-') and l[:1].islower() and not cur.endswith(' -'):
            pal = re.search(r'([A-Za-z’\-]+)-$', cur)
            union = (pal.group(1) + '-' + re.match(r'[A-Za-z’\-]+', l).group(0)).lower() if pal else ''
            conserva = union in oraculo() or union in CONSERVA
            GUIONES.append(('conserva ' if conserva else 'quita    ') + cur[-16:] + ' | ' + l[:16])
            cur = cur + l if conserva else cur[:-1] + l
        else:
            cur = cur + ' ' + l
    return re.sub(r'\s+', ' ', cur).strip().replace('pen-paper. net', 'pen-paper.net')       # la dirección web se parte tras el punto

def parrafos(L, cortes=None):
    """los párrafos de un bloque de líneas: cada párrafo empieza con sangría (la primera línea está más a la derecha que la segunda, mirando la extracción
    -layout); `cortes` = principios de párrafo a mano (para los recuadros de columna estrecha que se ciñen a una ilustración)"""
    if cortes is not None:
        idx = [0] + [next(i for i, l in enumerate(L) if casa(l[0], c)) for c in cortes if not casa(L[0][0], c)]
    else:
        col = [sangria(l, n) for l, n in L]
        idx = [0]
        for i in range(1, len(L) - 1):
            if col[i] is not None and col[i + 1] is not None and col[i] - col[i + 1] >= 3 and L[i][1] == L[i + 1][1]: idx.append(i)
    idx = sorted(set(idx)) + [len(L)]
    return [flujo(L[idx[j]:idx[j + 1]]) for j in range(len(idx) - 1)]

# ---------------------------------------------------------------------------------------------- bloques
def P(*tr, cortes=None):
    """un flujo de prosa: cada tr = (pág, ini, fin); lo que cruza una página se une"""
    L = []
    for t in tr: L += tramo(*t)
    return [{'p': x} for x in parrafos(L, cortes)]

def H(t): return [{'h': t}]
def C(t): return [{'c': t}]
def F(*tr):
    L = []
    for t in tr: L += tramo(*t)
    return [{'f': flujo(L)}]

def CAJA(titulo, *tr, cortes=None):
    L = []
    for t in tr: L += tramo(*t)
    return [{'caja': titulo, 'p': parrafos(L, cortes)}]

def CITA(*tr):
    """una cita en recuadro, sin título: los versos o párrafos y, aparte, la atribución («— …», que puede ocupar dos líneas)"""
    L = []
    for t in tr: L += tramo(*t)
    k = next(i for i, l in enumerate(L) if l[0].startswith('— '))
    return [{'caja': '', 'p': parrafos(L[:k]) + [flujo(L[k:])]}]

SELLOS = [('First', 'white horseman'), ('Second', 'red horseman'), ('Third', 'black horseman'), ('Fourth', 'pale horseman'), ('Fifth', 'false saints'), ('Sixth', 'herald'),
          ('Seventh', 'seven angels')]

def tabla_sellos():
    L = [l[0] for l in tramo(128, 'First white horseman')]
    filas, cur = [], None
    for l in L:
        for k, (s, d) in enumerate(SELLOS):
            if l.startswith(s + ' ' + d + ' '):
                cur = [s, d, [l[len(s) + len(d) + 2:]]]; filas.append(cur); break
        else:
            cur[2].append(l)
    assert len(filas) == 7
    return [{'tabla': {'t': 'Seal, demon and description (Story Hook: The Coming Apocalypse, p. 128)', 'cab': ['Seal', 'Demon', 'Description'],
                       'filas': [[a, b, flujo(c)] for a, b, c in filas]}}]

# ---------------------------------------------------------------------------------------------- las pestañas
def build():
    SEC = []
    def tab(id, n, pags, *bloques):
        B = []
        for b in bloques: B += b
        SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': B})

    tab('f-intro', 'Las tradiciones infernales (introducción)', '126-127',
        H('Chapter Thirteen: Infernal Traditions'),
        CITA((126, 'So when you recite', 'Since antiquity')),
        P((126, 'Since antiquity', 'Infernal Traditions$'), (127, 'characters can only receive', 'Misguided$'), cortes=None),
        CAJA('Designing New Traditions', (126, 'The traditions in this book', 'Designing New Traditions$')),
        H('Misguided Traditions'),
        P((127, 'Demons have deluded', 'Infernal Tradition:$')))

    tab('f-luciferinos', 'Los luciferinos', '127-129',
        H('Infernal Tradition: The Luciferans'),
        F((127, 'Favored Abilities: Debauchery,', 'How art thou fallen')),
        CITA((127, 'How art thou fallen', 'When the beings that would')),
        P((127, 'When the beings that would', 'And Saul, yet'), (128, 'ers as loyal', 'A group of Luciferans'), (129, 'while the other angels', 'Infernal Tradition:$')),
        CITA((127, 'And Saul, yet', None)),
        CAJA('Story Hook: The Coming Apocalypse', (128, 'A group of Luciferans', 'Story Hook: The Coming Apocalypse$')),
        tabla_sellos(),
        CAJA('Unknowing Evil', (129, 'It is quite possible', 'Bishops and their officials')))

    tab('f-strigae', 'Las strigae y los Benandanti', '129-131',
        H('Infernal Tradition: Strigae'),
        F((129, 'Favored Abilities: Debauchery, Effusion,', 'Since the earliest times')),
        P((129, 'Since the earliest times', 'Unknowing Evil$'), (130, 'that the forest was an evil', 'On some nights of the year'), (131, 'The leaders of this tradition', 'Infernal Tradition:$')),
        CITA((129, 'Bishops and their officials', None)),
        CAJA('The Benandanti', (130, 'On some nights of the year', 'The Benandanti$')),
        CAJA('Story Hook: The Night Battles', (130, 'While unaware of it', 'Story Hook: The Night Battles$')))

    tab('f-martillos', 'Los Martillos de las Brujas', '131-132',
        H('Infernal Tradition: The Witch-Hammers'),
        F((131, 'Favored Abilities: Ablating,', 'Whoever fell into his hands')),
        CITA((131, 'Whoever fell into his hands', 'This Infernal tradition is very')),
        P((131, 'This Infernal tradition is very', 'According to Hermetic legend'), (132, 'In the last paragraph', 'In 1022 in the town')),
        CAJA('Fenicil and the Malleus Epistula', (131, 'According to Hermetic legend', 'Fenicil and the Malleus Epistula$')),
        CAJA('The Orléans Heretics', (132, 'In 1022 in the town', 'The Orléans Heretics$')),
        CAJA('Story Hook: Legacy of Orléans', (132, 'True to the fears', 'Story Hook: Legacy of Orléans$')))

    tab('f-gnosticos', 'Tradiciones corruptas y los gnósticos oscuros', '133-134',
        H('Corrupt Traditions'),
        P((133, 'Some people are just plain evil', 'Infernal Tradition:$')),
        H('Infernal Tradition: Dark Gnostics'),
        F((133, 'Favored Abilities: Diablerie,', 'Of all the religious groups')),
        P((133, 'Of all the religious groups', 'The writings and prophecies'), (134, 'moral value.', 'Infernal Tradition:$')),
        CAJA('Joachim of Flora', (133, 'The writings and prophecies', 'Joachim of Flora$')),
        CAJA('Story Hook: Snake in the Grass', (134, 'The parish priest of a church', None)))

    tab('f-hueste', 'La Hueste Pavorosa', '134-136',
        H('Infernal Tradition: The Dread Host'),
        F((134, 'Favored Abilities: Binding,', 'Many peasant folk tales')),
        P((134, 'Many peasant folk tales', 'Story Hook: Snake$'), (135, 'die, essentially becoming', 'The lords and ladies'), (136, 'do this is not clear', 'Infernal Tradition:$')),
        CAJA('The Princes of Mecklenburg', (135, 'The lords and ladies', 'The Princes of Mecklenburg$')),
        CAJA('Story Hook: The White Sheep', (135, 'Miklos is the illegitimate', 'Story Hook: The White Sheep$')))

    tab('f-mulhidun', 'Los mulhidun', '136-137',
        H('Infernal Tradition: The Mulhidun'),
        F((136, 'Favored Abilities: Ablating,', 'To the north of the Persian')),
        P((136, 'To the north of the Persian', 'The Yezidi or Yazidi'), (137, 'demons. Not all Mulhidun', 'Hermetic$')),
        CAJA('The Real Mulhidun', (136, 'The Yezidi or Yazidi', 'The Real Mulhidun$')),
        CAJA('Story Hook: The Demon Scholar', (136, 'The Mulhidun are among the', None)))

    tab('f-damhadh', 'Tradiciones herméticas: los Damhadh-Duidsan', '137-138',
        H('Hermetic Traditions'),
        P((137, 'The Order of Hermes is not immune', 'Infernal Societas: The$')),
        H('Infernal Societas: The Damhadh-Duidsan'),
        F((137, 'Favored Abilities: Consumption,', 'When Pralix led her crusade')),
        P((137, 'When Pralix led her crusade', 'Ogam Writing$'), (138, 'Those few in the societas', 'A character who belongs')),
        CAJA('Ogam Writing', (137, 'Ogam (pronounced', None)),
        CAJA('Story Hook: The Spider’s Web', (138, 'A character who belongs', "Story Hook: The Spider’s Web$")))

    tab('f-vagorum', 'El Ordo Vagorum', '139',
        H('Infernal Societas: The Ordo Vagorum'),
        F((139, 'Favored Abilities: Consumption,', 'The Church faces a major')),
        P((139, 'The Church faces a major', 'If it is true, as is often said')),
        CAJA('Story Hook: A House of Ill-Repute', (139, 'If it is true, as is often said', 'Story Hook: A House of Ill-Repute$')))

    tab('f-tesalia', 'Las brujas de Tesalia', '140-142',
        H('Infernal Societas: The Witches of Thessaly'),
        F((140, 'Favored Abilties:', 'When the first Hermetic magi')),
        P((140, 'When the first Hermetic magi', None), (142, 'for some Thessalian magi', 'Story Hook:$')),
        CITA((141, '“Wild Erictho', 'The Thessalians were well known')),
        CAJA('Drawing Down the Moon', (141, 'The Thessalians were well known', 'Drawing Down the Moon$'),
             cortes=['The Thessalians were well known', 'With their Infernal sorcery today', 'A common use for this']),
        CAJA('Story Hook: The Bad Seed', (142, 'A baby is born to one', None)))

    tab('f-creditos', 'Colaboradores', '143',
        H('Contributors'),
        P((143, 'Erik Dahl writes', 'About the Authors$'), cortes=['Erik Dahl writes', 'Dedication: For my brother', 'Timothy Ferguson', 'The True Name of the unfortunate', 'Dedication: From LMS']),
        C('About the Authors'),
        P((143, 'Jason Cole attended', 'About the Illustrators$'), cortes=['Jason Cole', 'Kelley Hensing', 'D. Malachi', 'Brad McDevitt', 'Grey Thornberry']),
        C('About the Illustrators'))
    return SEC

if __name__ == '__main__':
    SEC = build()
    if '--lista' in sys.argv:
        for s in SEC:
            print('=====', s['id'], len(s['bloques']))
            for b in s['bloques']:
                k = list(b)[0]; v = b[k]
                if k == 'caja': v = '[' + v + '] ' + ' || '.join(b['p'])
                print(' ', k, '|', (v if isinstance(v, str) else json.dumps(v, ensure_ascii=False))[:3000 if '-t' in sys.argv else 110])
        print('\n'.join(GUIONES))
    else:
        with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
            json.dump({'fuente': FUENTE, 'sec': SEC}, f, ensure_ascii=False, indent=1)
        print('escrito', SALIDA, sum(len(s['bloques']) for s in SEC), 'bloques')
