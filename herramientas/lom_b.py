"""«Lords of Men», grupo B «Ocio noble: caza, caballos, torneos» (cap. V «Leisure», pp. 44-70, con el recuadro «Money in Ars Magica: A Recap» de la p. 70)
para la página «Señores de Hombres» (js/app/saga/lords-of-men.js): data/lom-b.json, y las fichas de animales del libro para el Bestiario
(js/app/saga/bestiariolomb.js).

  python -X utf8 herramientas/lom_b.py

Lee libros/en/lom.pdf con pdftotext -raw (orden del contenido: los recuadros salen al final del texto de la página, con su título; la
página del PDF es la impresa: la 44 del PDF es la 44 del libro), páginas 44 a 70. Cada pestaña dice qué líneas de qué página toma (los
recuadros se sacan y se ponen donde toca); los párrafos que el PDF corta en líneas se unen, se quitan cabeceras y pies, se arreglan las
ligaduras rotas del PDF (fi, fl) y se rehacen las listas que el PDF desordena (los números y las viñetas salen mezclados con el texto).
Las tablas se montan mirando el texto de la página. Las erratas del libro se copian tal cual. La pestaña de la p. 43 (el final del recuadro
del capítulo IV) es del grupo A. Texto de «Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'lom.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'lom-b.json')
SALIDA_JS = os.path.join(RAIZ, 'js', 'app', 'saga', 'bestiariolomb.js')
FUENTE = '«Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
# palabras compuestas que el PDF corta en fin de línea y que conservan su guion
GUION = {'well-stocked', 'near-white', 'one-way', 'round-by-round', 'protect-the-king'}


class Ln(str):
    """una línea del PDF; .ind es True si empieza con sangría (primera línea de un párrafo)"""
    ind = False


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
        x = Ln(re.sub(r'(fi|fl) (?=[a-z])', r'\1', l.strip()))     # ligaduras rotas: «benefi t», «fl ushed»
        c, ref = cols[i], None
        if c is not None:
            for j in range(i - 1, -1, -1):
                if cols[j] is not None and abs(cols[j] - c) <= 8:
                    ref = cols[j]
                    break
            if ref is None:
                ref = min(y for y in cols if y is not None and abs(y - c) <= 8)
        x.ind = c is not None and 2 <= c - ref <= 4
        L.append(x)
    assert L[0] == str(p), (p, L[0])
    L = L[1:]
    while L and not L[-1].strip():
        L.pop()
    if L and L[0] == 'Lords of Men':
        L = L[1:]
    while L and L[-1] in ('Lords of Men', 'Chapter Five'):
        L.pop()
    return L


P = {p: pdftxt(p) for p in range(44, 71)}


def idx(p, s, desde=0):
    for i in range(desde, len(P[p])):
        if (P[p][i] == s[1:]) if s.startswith('=') else P[p][i].startswith(s):     # «=texto»: la línea entera
            return i
    raise AssertionError((p, s))


def ex(p, a=None, b=None, desde_b=None):
    """líneas de la página p desde la que empieza con a (o el principio) hasta la que empieza con b (sin incluirla; o el final)"""
    i = 0 if a is None else idx(p, a)
    j = len(P[p]) if b is None else idx(p, b, i + 1 if desde_b is None else desde_b)
    return P[p][i:j]


def junta_renglones(a, b):
    """une dos líneas: quita el guion de fin de línea (salvo en las palabras compuestas conocidas)"""
    if a.endswith('-') and not a.endswith(' -') and b[:1].islower():
        pal = a.split(' ')[-1] + b.split(' ')[0]
        if pal.lower().rstrip('.,;:)”') in GUION:
            return a + b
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
            tit[t] = (k, t.replace('|', ' ').replace('  ', ' '))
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
        if cur and getattr(x, 'ind', False) and ant.endswith(TERMINA):
            cierra()
        if cur:
            if cur.endswith('-') and not cur.endswith(' -') and x[:1].islower():
                UNIDOS.add(cur.split(' ')[-1] + '|' + x.split(' ')[0])
            cur = junta_renglones(cur, str(x))
        else:
            cur = str(x)
        ant = str(x)
        if ant.endswith(TERMINA) and len(ant) < W * umbral:
            cierra()
    cierra()
    return une_cortes(out)


def une_cortes(B):
    """une los párrafos que el cambio de página corta (el primero no acaba en punto y el siguiente empieza en minúscula)"""
    out = []
    for b in B:
        if out and isinstance(b.get('p'), str) and isinstance(out[-1].get('p'), str) and 'caja' not in b and 'caja' not in out[-1] and not out[-1]['p'].endswith(TERMINA + (')',)):
            out[-1] = {'p': junta_renglones(out[-1]['p'], b['p'])}
        else:
            out.append(b)
    return out


def parrafos(L, **k):
    return [b['p'] for b in parr(L, **k) if 'p' in b]


def caja(titulo, L, **k):
    return {'caja': titulo, 'p': parrafos(L, **k)}


def lista(L):
    """una lista cuyos números o viñetas el PDF mezcla con el texto: la primera línea de cada punto va justo antes de su marca"""
    marca = re.compile(r'^(\d+\.|•)$')
    pos = [i for i, x in enumerate(L) if marca.match(x)]
    items = []
    for n, j in enumerate(pos):
        fin = (pos[n + 1] - 1) if n + 1 < len(pos) else len(L)
        t = L[j - 1]
        for x in L[j + 1:fin]:
            t = junta_renglones(t, x)
        items.append(re.sub(r'\s+', ' ', t).strip())
    return items


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota:
        d['nota'] = nota
    return {'tabla': d}


SEC = []


def seccion(id, n, pags, B):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': une_cortes(B)})


# ---------------------------------------------------------------------------------------------------- fichas de animales
ROT = ('Characteristics:', 'Size:', 'Confidence', 'Virtues & Flaws:', 'Virtues and Flaws:', 'Qualities:', 'Personality Traits:', 'Combat:', 'Soak:',
       'Fatigue Levels:', 'Fatigue levels:', 'Wound Penalties:', 'Abilities:', 'Natural Weapons:', 'Bite:', 'Dodge:', 'Grapple:', 'Hooves:', 'Talons:', 'Beak:',
       '* Includes', 'The Pack leader', '+')
FICHAS = []      # [(id, nombre, [(rótulo, texto)], prosa [párrafos], pag)]


def campos(L):
    """líneas de una ficha -> [(etiqueta, texto)]; cada línea que empieza con un rótulo abre un campo nuevo; las demás continúan el anterior"""
    out = []
    for x in L:
        if x.startswith(ROT) and not (x.startswith('+') and not re.match(r'^\+\d+ to ', x)):
            out.append(x)
        else:
            out[-1] = junta_renglones(out[-1], x)
    return [re.sub(r'\s+', ' ', x).strip() for x in out]


def ficha(id, nombre, pag, L, prosa=(), sec='', extra=None):
    f = campos(L)
    FICHAS.append({'id': id, 'nombre': nombre, 'pag': pag, 'campos': f, 'prosa': list(prosa), 'sec': sec, 'extra': extra or {}})
    # la ficha está en el Bestiario (bestiariolomb.js, con su texto en «notas»): en el libro queda solo la nota
    return {'n': '[Ficha en el Bestiario (reino mundano): ' + nombre + ', p. ' + str(pag) + ']'}


# ---------------------------------------------------------------------------------------------------- 1. Ocio y pasatiempos (pp. 44-46)
seccion('b-ocio', 'Ocio: juegos, apuestas y deporte', '44-46', (
    parr(ex(44), heads=('Leisure',), subs=('Pets', 'Outdoor Pursuits')) +
    parr(ex(45, None, 'Some Unusual Pets'), subs=('Board Games', 'Gambling')) +
    [caja('Story Seed: Chess Partners', ex(46, 'Story Seed:', 'A Game of Chance?')[2:]),
     caja('A Game of Chance?', ex(46, 'A Game of Chance?', 'Story Seed: The')[1:])]))

# ---------------------------------------------------------------------------------------------------- 2. Mascotas poco comunes (p. 45)
MASCOTA = ex(45, 'Some Unusual Pets', 'Magpie')[1:]
seccion('b-mascotas', 'Mascotas poco comunes', '45', [
    {'h': 'Some Unusual Pets'}, {'p': parrafos(MASCOTA)[0]},
    ficha('lom-urraca', 'Magpie', 45, ex(45, 'Magpie', 'Monkey')[1:], sec='mascotas'),
    ficha('lom-mono', 'Monkey', 45, ex(45, 'Monkey', 'Squirrel')[1:], sec='mascotas'),
    ficha('lom-ardilla', 'Squirrel', 45, ex(45, 'Squirrel')[1:], sec='mascotas')])

# ---------------------------------------------------------------------------------------------------- 3. Bebida, música y banquete (pp. 46-48)
HEADS46 = ('Good Drink, Song,|and Dance', 'The Feast')
seccion('b-banquete', 'Bebida, música y banquete', '46-48', (
    parr(ex(46, 'Good Drink, Song,', 'Story Seed:'), heads=HEADS46, subs=('Preparing the Feast',)) +
    parr(ex(47, None, 'Story Seed: Rats'), subs=('The Noble Diet', 'Seating the Guests,|and Good Manners')) +
    parr(ex(48, None, 'The Hunt'), subs=('Time to Eat', 'The Host')) +
    [caja('Story Seed: The New Dance', ex(46, 'Story Seed: The', None)[2:]),
     caja('Story Seed: Rats in the Kitchens', ex(47, 'Story Seed: Rats', '=Story Seed:')[2:]),
     caja('Story Seed: Damsel’s Tresses', ex(47, '=Story Seed:', 'Story Seed: The')[2:]),
     caja('Story Seed: The Silent Damsel', ex(47, 'Story Seed: The')[2:]),
     caja('Story Seed: Village Politics', ex(48, 'Story Seed:')[2:])]))
# («Story Seed: The New Dance» sale en la p. 46 detrás de «A Game of Chance?»)
SEC[-1]['bloques'][-5]['p'] = parrafos(ex(46, 'Story Seed: The')[2:])

# ---------------------------------------------------------------------------------------------------- 4. La caza: derechos y etiqueta (pp. 48-49, 52)
seccion('b-caza', 'La caza: derechos, furtivos y etiqueta', '48-49, 52', (
    parr(ex(48, 'The Hunt', 'Story Seed:'), heads=('The Hunt',)) +
    parr(ex(49, None, 'Varieties of Hunting')) +
    [caja('Story Seed: Poachers', ex(52, 'Story Seed: Poachers')[1:])]))

# ---------------------------------------------------------------------------------------------------- 5. Perros de caza (pp. 49-51)
HUNTING_DOGS_INTRO = ex(50, 'Hunting Dogs', 'Lymer')[1:]
PERROS = [('lom-lymer', 'Lymer', 'Alaunt'), ('lom-alaunt', 'Alaunt', 'Greyhound'), ('lom-lebrel', 'Greyhound', 'Running Dog'),
          ('lom-perro-de-carrera', 'Running Dog', 'Mastiff'), ('lom-mastin', 'Mastiff', None)]
seccion('b-perros', 'Perros de caza', '49-51', (
    parr(ex(49, 'Varieties of Hunting'), heads=('Varieties of Hunting',), subs=('Hounds',)) +
    parr(ex(51, None, 'Hounds and Aging'), subs=()) +
    parr(ex(51, 'Hounds and Aging', 'Hunting with Hounds'), subs=('Hounds and Aging',)) +
    [{'h': 'Hunting Dogs'}, {'p': parrafos(HUNTING_DOGS_INTRO)[0]}] +
    [ficha(i, n, 50, ex(50, n, s)[1:] if s else ex(50, n)[1:], sec='caza') for i, n, s in PERROS]))

# ---------------------------------------------------------------------------------------------------- 6. Domar criaturas (p. 51)
seccion('b-domado', 'Domar criaturas', '51', parr(ex(51, 'Taming Creatures'), heads=('Taming Creatures',)))

# ---------------------------------------------------------------------------------------------------- 7. Caza con jauría (pp. 51-53)
F_PURSUIT = {'f': 'Pursuit Total: Hound’s Perception + hound’s Hunt + stress die – lowest Fatigue penalty among the hounds'}
F_EVASION = {'f': 'Evasion Total: Prey’s Dexterity + Athletics + Terrain Bonus (starts at 6) + stress die – Fatigue penalty'}
CH = ex(52, 'Pursuit Total:', 'If the Evasion Total')
assert CH[3] == 'vs.'
JA52A = parr(ex(52, None, 'Pursuit Total:'), subs=('The Assembly', 'The Relay', 'The Finding', 'The Chase'))
seccion('b-jauria', 'Caza con jauría: de la búsqueda a la muerte', '51-53', (
    parr(ex(51, 'Hunting with Hounds', 'Taming Creatures'), heads=('Hunting with Hounds',), subs=('The Quest',)) +
    JA52A + [F_PURSUIT, {'p': 'vs.'}, F_EVASION] +
    parr(ex(52, 'If the Evasion Total', 'Story Seed: Poachers'), subs=('The Kill',)) +
    parr(ex(53, None, 'Bow and Stable'), subs=('The Unmaking and Curee',)) +
    [{'caja': 'The Terrain Bonus', 'p': parrafos(ex(53, '=The Terrain Bonus', '=The Relay')[1:])},
     {'caja': 'The Relay', 'p': parrafos(ex(53, '=The Relay', '=The Hunters')[1:])},
     {'caja': 'The Hunters', 'p': parrafos(ex(53, '=The Hunters', 'Story Seed:')[1:])}]))
# la caja del Bono de Terreno es una sola, con sus apartados «The Relay» y «The Hunters»
_t = SEC[-1]['bloques']
_t[-3:] = [{'caja': 'The Terrain Bonus', 'p': _t[-3]['p'] + ['The Relay'] + _t[-2]['p'] + ['The Hunters'] + _t[-1]['p']}]
# (el título «The Chase» y lo que sigue se ordenan arriba; el texto se junta en el orden del libro)

# ---------------------------------------------------------------------------------------------------- 8. Caza con arco, presas y relatos de caza (pp. 53-54)
seccion('b-arco', 'Caza con arco y presas', '53-54', (
    parr(ex(53, 'Bow and Stable', '=The Terrain Bonus'), heads=('Bow and Stable|Hunting', 'Hunting Stories')) +
    parr(ex(54), heads=('The Prey',)) +
    [caja('Story Seed: Errant Arrow', ex(53, 'Story Seed:')[1:])]))

# ---------------------------------------------------------------------------------------------------- 9. Caballos (pp. 55-57)
CAB = [('lom-destrier', 'Noble Warhorse (Destrier)', 55, ex(55, 'Noble Warhorse', 'Destriers are the')[1:], ex(55, 'Destriers are the', 'Warhorse')),
       ('lom-courser', 'Warhorse (Courser or Rouncey)', 55, ex(55, 'Characteristics: Cun –2, Per 0', 'Coursers are the')[0:], ex(55, 'Coursers are the', '(continued')),
       ('lom-palfrey', 'Riding Horse (Palfrey or Jennet)', 56, ex(56, 'Characteristics: Cun –2, Per –1', 'Palfreys are the'), ex(56, 'Palfreys are the', 'Draught Horse')),
       ('lom-hackney', 'Draught Horse (Hackney)', 56, ex(56, 'Characteristics: Cun –3', 'The hackney is'), ex(56, 'The hackney is', 'Working Pony')),
       ('lom-pony', 'Working Pony (Fell or Icelandic)', 56, ex(56, 'Characteristics: Cun –2, Per +1', 'This sturdy pony'), ex(56, 'This sturdy pony'))]
CAJAS_CAB = [ficha(i, n, pg, L, parrafos(pr), sec='caballos') for i, n, pg, L, pr in CAB]
I_CAJA = idx(55, 'The following templates') - 1
assert P[55][I_CAJA] == 'Horses'
seccion('b-caballos', 'Caballos', '55-57', (
    parr(P[55][:I_CAJA], heads=('Horses',), subs=('The Types of Horses',)) +
    parr(ex(56, None, 'Horses (continued)')) +
    [{'c': 'Horses'}, {'p': parrafos(ex(55, 'The following templates', 'Noble Warhorse'))[0]}] +
    CAJAS_CAB +
    parr(ex(57, 'The Care of Horses', 'Hawking'), heads=('The Care of Horses',), subs=('Horses and Aging',)) +
    [caja('A Note on Size and Capacity', ex(57, 'A Note on Size', None)[2:])]))

# ---------------------------------------------------------------------------------------------------- 10. Cetrería (pp. 57-59)
ROLL = ex(58, 'Roll Result', 'While certain birds')
filas, cur = [], None
for x in ROLL[1:]:
    m = re.match(r'^(0 or less|\d+[–-]\d+|21\+)\s*(.*)$', x)
    if m:
        cur = [m.group(1), m.group(2)]
        filas.append(cur)
    else:
        cur[1] = junta_renglones(cur[1], x)
T_HAWK = tabla('Presence + Animal Handling', ['Roll', 'Result'], [[a, re.sub(r'\s+', ' ', b)] for a, b in filas])
PREY = [x.split() for x in ex(58, 'Partridge', 'Story Seed: The')]
assert len(PREY) == 7 and all(len(x) == 11 for x in PREY), PREY
T_PREY = tabla('Some Typical Prey Animals', ['Type', 'Size', 'Str', 'Sta', 'Dex', 'Qik', 'Init', 'Atk', 'Def', 'Dam', 'Soak'], PREY)
G59 = ex(59, 'Gyrfalcon (Falco)', 'Gyrfalcon: These')
PROSA_G = parrafos(ex(59, 'Gyrfalcon: These'))
GYR = ficha('lom-gerifalte', 'Gyrfalcon (Falco)', 59, G59[1:], PROSA_G, sec='cetreria')
HAWK_INTRO = parrafos(ex(59, 'Hawks and Falcons', 'Gyrfalcon (Falco)')[1:])[0]
seccion('b-cetreria', 'Cetrería', '57-59', (
    parr(ex(57, 'Hawking', 'A Note on Size'), heads=('Hawking',)) +
    parr(ex(58, None, 'Roll Result')) +
    [T_HAWK] +
    parr(ex(58, 'While certain birds', '=Running an'), subs=('Birds and Aging',)) +
    [T_PREY, caja('Story Seed: The Vanishing Hawk', ex(58, 'Story Seed: The')[2:]),
     {'h': 'Hawks and Falcons'}, {'p': HAWK_INTRO}, GYR]))

# ---------------------------------------------------------------------------------------------------- 11. Perreras, mews y cuadras (pp. 58-61)
TABLAS = [
    tabla('Kennels', ['Quality', 'Capacity (hounds)', 'Maintenance (pounds/year)', 'Staff', 'Living Conditions Modifier'], [
        ['Shoddy (Inn/Farm)', '8', '0', '0', '–1'], ['Standard (Knight)', '16', '1', '2', '0'], ['Superior (Noble)', '48', '5', '6', '+1'],
        ['Excellent (Great Noble)', '80', '20', '12', '+2'], ['Royal', '150+', '100', '36', '+3']]),
    tabla('Mews', ['Quality', 'Capacity (birds)', 'Maintenance (pounds/year)', 'Staff', 'Living Conditions Modifier'], [
        ['Shoddy (Loft)', '3', '0', '0', '–1'], ['Standard (Knight)', '6', '0', '1', '0'], ['Superior (Noble)', '15', '5', '3', '+1'],
        ['Excellent (Great Noble)', '30', '10', '5', '+2'], ['Royal', '100', '100', '10', '+3']]),
    tabla('Stables', ['Quality', 'Capacity (horses)', 'Maintenance (pounds/year)', 'Staff', 'Living Conditions Modifier'], [
        ['Shoddy (Inn/Farm)', '3', '0', '0', '–1'], ['Standard (Knight)', '6', '1 per horse*', '2', '0'], ['Superior (Noble)', '18', '2 per horse', '6', '+1'],
        ['Excellent (Great Noble)', '40', '3 per horse', '12', '+2'], ['Royal', '250', '5 per horse', '36', '+3']],
        '*Knights do not need to pay this maintenance, however, as it is already calculated in their expenditure.')]
assert P[60][-2].startswith('*Knights do not need')
ESTAB = (parr(ex(58, '=Running an', 'Some Typical Prey'), heads=('Running an|Establishment',)) +
         parr(ex(59, None, 'Hawks and Falcons')) +
         parr(ex(60, None, 'Kennels, Mews, and Stables Tables'), subs=('The Kennels', 'The Mews', 'The Stables', 'Living Conditions|and Specialists')) +
         parr(ex(61, None, 'Romance')))
seccion('b-establecimientos', 'Perreras, mews y cuadras', '58-61', ESTAB + [{'h': 'Kennels, Mews, and Stables Tables'}] + TABLAS)

# ---------------------------------------------------------------------------------------------------- 12. Nuevas Virtudes (p. 61)
V = ex(61, 'New Virtues')
iK, iF, iM = idx(61, 'Master of Kennels') - idx(61, 'New Virtues'), idx(61, 'Falconer') - idx(61, 'New Virtues'), idx(61, 'Marshal') - idx(61, 'New Virtues')
VIRT = {}
for nom, a, b in (('Master of Kennels', iK, iF), ('Falconer', iF, iM), ('Marshal', iM, len(V))):
    tipo = V[a + 1]
    assert tipo == 'Social Status, Minor', tipo
    VIRT[nom] = parrafos(V[a + 2:b])
seccion('b-virtudes', 'Nuevas Virtudes: Master of Kennels, Falconer y Marshal', '61', [
    {'h': 'New Virtues'}] + sum(([{'c': n}, {'n': 'Social Status, Minor'}] + [{'p': t} for t in VIRT[n]] for n in VIRT), []))

# ---------------------------------------------------------------------------------------------------- 13. Romance (pp. 61-63)
R62 = ex(62, None, 'The Rules of Love')
R62b = ex(62, 'The Rules of Love', None)
LEYES = lista(R62b[2:R62b.index('Love is an inborn suffering, which')])
assert len(LEYES) == 12, LEYES
CITA = ex(62, 'Love is an inborn suffering', None)
cita = parrafos(CITA[:-1])
seccion('b-romance', 'Romance: el amor cortés', '61-63', (
    parr(ex(61, 'Romance', 'New Virtues'), heads=('Romance',), subs=('The Pursuit of Love',)) +
    parr(R62) +
    [{'c': 'The Rules of Love'}, {'p': R62b[1]}, {'l': LEYES}, {'caja': '', 'p': cita + [CITA[-1]]}] +
    [caja('Is Love True?', ex(63, 'Is Love True?')[1:])]))

# ---------------------------------------------------------------------------------------------------- 14. Patronazgo (pp. 63-64)
seccion('b-patronazgo', 'Patronazgo', '63-64', (
    parr(ex(63, 'Patronage', 'Is Love True?'), heads=('Patronage',)) +
    parr(ex(64, None, '=The'))))

# ---------------------------------------------------------------------------------------------------- 15. El torneo: sede, costes y reglas (pp. 64-66)
SEM66 = [i for i, x in enumerate(P[66]) if x.startswith('Story Seed:')]
assert len(SEM66) == 3
BOHORT = ex(65, 'Bohorts, Tirocinia, and Jousts')[1:]
seccion('b-torneo', 'El torneo: sede, costes y reglas de la melé', '64-67', (
    parr(ex(64, '=The', None), heads=('The|Tournament',)) +
    parr(ex(65, None, 'Bohorts, Tirocinia, and Jousts'), subs=('Staging a Tournament', 'Patronage', 'Costs')) +
    parr(ex(66, None, 'Story Seed: The'), subs=('Team Sponsors', 'The Tournament Site', 'Lodgings', 'Tournament as Fair', 'Rules of Melee')) +
    parr(ex(67, None, '=Ransom')) +
    [caja('Bohorts, Tirocinia, and Jousts', BOHORT),
     caja('Story Seed: The Silent Tourney', P[66][SEM66[0] + 2:SEM66[1]]),
     caja('Story Seed: The Falcon of Virtue', P[66][SEM66[1] + 2:SEM66[2]]),
     caja('Story Seed: A Hermetic Sponsor', P[66][SEM66[2] + 2:])]))

# ---------------------------------------------------------------------------------------------------- 16. Combate de torneo, justas y esgrima (pp. 67-68)
seccion('b-combate-torneo', 'Rescates, compañías, justas y esgrima', '67-68', (
    parr(ex(67, '=Ransom', 'Profession Herald'), subs=('Ransom', 'Companies of Men', 'Tournament Combat', 'The Commencailles', 'Jousting')) +
    parr(ex(68, None, 'The Grand Charge'), subs=('Fencing',)) +
    [caja('Profession Herald', ex(67, 'Profession Herald', 'Magic at the Tournament')[1:]),
     caja('Magic at the Tournament', ex(67, 'Magic at the Tournament', 'Story Seed: The Craftsman')[1:]),
     caja('Story Seed: The Craftsman', ex(67, 'Story Seed: The Craftsman')[1:])]))

# ---------------------------------------------------------------------------------------------------- 17. La gran carga y la Reputación (p. 68)
G68 = ex(68, 'The Grand Charge', 'Gaining and Losing')
i_rec = G68.index('Recets')
ALTA = parr(G68[:i_rec], heads=('The Grand Charge',), subs=('High Ambition',))
ALTA_L = ['Recets and other out-of-bounds areas are treated as baggage areas.', 'All combat is non-lethal.', 'The only troops involved are knights, serjeants, and men-at-arms.',
          'There is no territorial advantage or weight of numbers bonus.']
assert G68[i_rec:i_rec + 3] == ['Recets', '• and other out-of-bounds areas are', 'treated as baggage areas.']
R68 = ex(68, 'Gaining and Losing', '=Melee Events Table')
R68 = [x for x in R68]
iL = R68.index('Riding at the head of a company earns 1')
iC = R68.index('Company Reputations')
REP_L = lista(R68[iL:iC])
assert len(REP_L) == 6, REP_L
EV = ex(68, '=Melee Events Table')[1:]
iR = EV.index('Roll Result')
EVF, cur = [], None
for x in EV[iR + 1:]:
    m = re.match(r'^(\d+[–-]\d+|\d+\+)\s*(.*)$', x)
    if m:
        cur = [m.group(1), m.group(2)]
        EVF.append(cur)
    else:
        cur[1] = junta_renglones(cur[1], x)
EVF = [[a, re.sub(r'\s+', ' ', b)] for a, b in EVF]
assert len(EVF) == 9, EVF
T_EV = tabla('Melee Events Table', ['Roll', 'Result'], EVF)
seccion('b-melee', 'La gran carga, la melé y la Reputación', '68', (
    ALTA + [{'l': ALTA_L}] + parr(ex(68, 'If the player characters survive', 'Gaining and Losing')) +
    parr(R68[:iL], heads=('Gaining and Losing|Reputation',)) + [{'l': REP_L}] +
    parr(R68[iC:], subs=('Company Reputations',)) +
    [{'c': 'Melee Events Table'}, {'p': parrafos(EV[:iR])[0]}, T_EV]))

# ---------------------------------------------------------------------------------------------------- 18. Patronazgo del torneo, ingresos y premios (p. 69)
P69 = ex(69, None, 'Labor Points from Stories')
iH = P69.index('Hosting one or more tournaments in a')
iT = P69.index('Tournaments as Income')
PAT_L = lista(P69[iH:iT])
assert len(PAT_L) == 2, PAT_L
seccion('b-premios', 'Patronazgo del torneo, ingresos y premios', '69', (
    parr(P69[:iH], heads=(), subs=('Patronage',)) + [{'l': PAT_L}] +
    parr(P69[iT:], subs=('Tournaments as Income', 'Awards')) +
    [caja('Labor Points from Stories', ex(69, 'Labor Points from Stories', 'William Marshal')[1:]),
     caja('William Marshal', ex(69, 'William Marshal', 'Story Seed: The')[1:]),
     caja('Story Seed: The Mantle is Passed', ex(69, 'Story Seed: The')[2:])]))

# ---------------------------------------------------------------------------------------------------- 19. Dinero en Ars Magica: resumen (p. 70)
M70 = ex(70, None, 'Money in Ars Magica: A Recap')
seccion('b-dinero', 'El dinero en Ars Magica: resumen', '70', (
    [{'h': 'Money in Ars Magica: A Recap'}] +
    parr(M70, subs=('The Simple System, From the|Core Rulebook', 'The Mythic Pound System,|From Covenants'))))


# ---------------------------------------------------------------------------------------------------- Bestiario
def num(s):
    return int(s.replace('–', '-').replace('−', '-').replace('+', ''))


def js(x):
    return json.dumps(x, ensure_ascii=False)


CAR = ['Cun', 'Per', 'Pre', 'Com', 'Str', 'Sta', 'Dex', 'Qik']


def entrada(f):
    d = {c.split(':')[0]: c.split(':', 1)[1].strip() for c in [x for x in f['campos'] if x.startswith(('Characteristics:', 'Size:', 'Soak:', 'Fatigue Levels:', 'Fatigue levels:', 'Personality Traits:', 'Abilities:', 'Confidence'))] if ':' in c}
    ch = d['Characteristics']
    car = []
    for k in CAR:
        m = re.search(r'\b' + k + r' ([+–\-−]?\d+)', ch)
        assert m, (f['nombre'], k, ch)
        car.append(num(m.group(1)))
    atq = []
    for x in f['campos']:
        m = re.match(r'^(Bite|Dodge|Grapple|Hooves|Talons|Beak): Init ([^,]+), Attack ([^,]+), Defense ([^,]+), Damage (.+)$', x)
        if m:
            atq.append({'n': m.group(1), 'ini': m.group(2).replace('*', ''), 'ata': m.group(3), 'def': m.group(4), 'dan': m.group(5)})
    for a in atq:
        for k in ('ini', 'ata', 'def'):
            a[k] = 'n/a' if a[k] == 'n/a' else num(a[k])
        a['dan'] = a['dan'] if not re.match(r'^[+–\-−]?\d+$', a['dan']) else num(a['dan'])
    hab = []
    for m in re.finditer(r'([A-Z][A-Za-z ]+?) (\d+) \(([^)]*)\)', d.get('Abilities', '')):
        hab.append({'n': m.group(1).strip(), 'v': int(m.group(2)), 'esp': m.group(3)})
    resto = [x for x in f['campos'] if not x.startswith(('Characteristics:', 'Size:', 'Soak:', 'Fatigue Levels:', 'Fatigue levels:', 'Personality Traits:', 'Abilities:', 'Combat:'))
             and not re.match(r'^(Bite|Dodge|Grapple|Hooves|Talons|Beak): Init', x)]
    return d, car, atq, hab, resto


def fichas_js():
    L = ['/* Fichas de animales de «Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games), para añadirlas a la saga desde el Bestiario',
         '   (bestiarioasist.js). Una entrada es como las de bestiarioprovenza.js, { id, sec, pag, reino, nombre, concepto, tam, car, c }, con sec la sección',
         '   del libro y pag su página impresa. El texto de las fichas es el del libro, literal y en inglés (nombres, Cualidades, Habilidades y especialidades);',
         '   solo las etiquetas del Bestiario (Aguante, Ataq., Def., etc.) salen en español. Sin Poder: reino \'\' (el reino mundano). Las que traen la',
         '   descripción del libro la llevan en «notas». Lo genera herramientas/lom_b.py a partir de libros/en/lom.pdf. */',
         '',
         "const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });",
         '',
         "export const LOMB_LIBRO = '«Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games), fichas literales en inglés';",
         'export const LOMB_SECS = [',
         '  ["mascotas", "Mascotas poco comunes", "Capítulo V, p. 45: la urraca, el mono y la ardilla."],',
         '  ["caza", "Perros de caza", "Capítulo V, p. 50: el lymer, el alaunt, el galgo, el perro de carrera y el mastín."],',
         '  ["caballos", "Caballos", "Capítulo V, pp. 55-56: el destrier, el caballo de guerra, el palafrén, el caballo de tiro y el poni de trabajo."],',
         '  ["cetreria", "Cetrería", "Capítulo V, p. 59: el gerifalte (y, en sus notas, las demás aves de cetrería)."],',
         '];', '', 'export const LOMB = [']
    for f in FICHAS:
        d, car, atq, hab, resto = entrada(f)
        tam = num(d['Size'])
        fat = d.get('Fatigue Levels') or d.get('Fatigue levels')
        sk = d.get('Soak')
        conf = ''
        for x in f['campos']:
            m = re.match(r'^Confidence(?: Score)?:? (.+)$', x)
            if m:
                conf = m.group(1)
        aguante = num(sk) if sk else None
        cual = ' '.join(x for x in resto if not x.startswith('Confidence'))
        heridas = next((x for x in f['campos'] if x.startswith('Wound Penalties:')), '')
        rasgos = d.get('Personality Traits', '')
        notas = ' '.join(f['prosa'])
        if aguante is None:
            aguante = num(re.search(r'Sta ([+–\-−]?\d+)', d['Characteristics']).group(1))
            notas = ('[Nota de Europa Mítica: el libro no da la línea «Soak» de esta ficha; el Aguante se pone igual que la Stamina (Sta), como en las demás fichas de caballos del libro.] ' + notas).strip()
        cualtxt = ' · '.join(x for x in resto if not x.startswith(('Wound Penalties:', 'Confidence')))
        cualtxt = (cualtxt + ' · ' + heridas).strip(' ·')
        e = ('  { id: %s, sec: %s, pag: %d, reino: \'\', nombre: %s, concepto: \'\', tam: %d, car: C(%s),\n'
             '    c: { reino: \'\', poder: 0, forma: "", animal: true, edad: "", confianza: %s, aguante: %d, fatiga: %s, carga: "",\n'
             '      ataques: %s,\n      habilidades: %s,\n      poderes: [],\n      cualidades: %s, rasgos: %s, reputaciones: "", equipo: "", vis: "",\n'
             '      apariencia: "",\n      notas: %s } },') % (
            js(f['id']), js(f['sec']), f['pag'], js(f['nombre']), tam, ', '.join(str(n) for n in car), js(conf), aguante, js(fat),
            js(atq), js(hab), js(cualtxt), js(rasgos), js(notas))
        L.append(e)
    L.append('];')
    return '\n'.join(L) + '\n'


def main():
    with open(SALIDA, 'w', encoding='utf8') as f:
        json.dump({'fuente': FUENTE, 'sec': SEC}, f, ensure_ascii=False, indent=1)
        f.write('\n')
    with open(SALIDA_JS, 'w', encoding='utf8') as f:
        f.write(fichas_js())
    for s in SEC:
        print(s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    print('fichas:', len(FICHAS))
    if '-v' in sys.argv:
        print('\n--- guiones unidos al cortar línea:')
        for x in sorted(UNIDOS):
            print('  ', x)


if __name__ == '__main__':
    main()
