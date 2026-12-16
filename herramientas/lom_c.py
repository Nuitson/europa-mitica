"""Los capítulos VI y VII de «Lords of Men» (Manorial Fiefs y The Peasantry, impresas pp. 71-101) para la página #lords-of-men
(js/app/saga/lords-of-men.js, grupo c): data/lom-c.json.

  python -X utf8 herramientas/lom_c.py            (resumen de lo que saldría)
  python -X utf8 herramientas/lom_c.py escribe    (escribe data/lom-c.json)
  python -X utf8 herramientas/lom_c.py texto      (vuelca todo el texto de las pestañas, para revisarlo)

Lee libros/en/lom.pdf con pdftotext -raw (orden de lectura por columnas; el número de página del PDF es el de la impresa) y -layout (para
saber qué líneas abren párrafo: las que llevan sangría). El texto se copia literal, en inglés: solo se quitan cabeceras y números de
página, se unen las líneas cortadas del PDF (y los guiones de fin de línea), se arreglan las «fi» partidas de la p. 85 y se parten los
párrafos. Los recuadros (que el PDF pone al final de la página) se sacan y se ponen en su tema. Las erratas del libro se copian.
Estas páginas no tienen tablas. Texto de «Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'lom.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'lom-c.json')
FUENTE = '«Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '…', '.”', '!”', '?”', '.’', '?’')
UNIDOS = []   # (resto, siguiente) de cada guion de fin de línea que se ha quitado (para revisarlos)

# guiones de fin de línea que SON parte de la palabra (se conservan): (final de la línea sin guion, principio de la siguiente)
CONSERVA = {('one', 'quarter'), ('one', 'sixth'), ('half', 'virgate'), ('great', 'great'), ('great-great', 'grandparent'), ('two', 'ox'),
            ('three', 'field'), ('pre', 'Christian'), ('non', 'resident'), ('run', 'down')}


# líneas que abren párrafo aunque el -layout no muestre la sangría (arriba de columna, línea corta)
FUERZA = ('A piece of land that', 'Technically no serf is able', 'The bailiff (or beadle')

# líneas que el -layout marca con sangría pero siguen el párrafo
NOROMPE = ('Other duties also require',)


class Ln(str):
    """una línea del PDF; .ind es True si empieza con sangría (primera línea de un párrafo)"""
    ind = False


def pdftxt(p, modo):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', modo, '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.replace('\x07', '').rstrip() for l in t.replace('\x0c', '').split('\n')]


def pagina(p):
    """las líneas de la página en orden de lectura (-raw), marcando las que empiezan con sangría según la maquetación (-layout)"""
    raw, lay = pdftxt(p, '-raw'), pdftxt(p, '-layout')
    usado, cols = set(), []
    for i, l in enumerate(raw):
        t = l.strip()
        cols.append(None)
        if len(t) < 12:
            continue
        k = t[:20]
        for j, y in enumerate(lay):
            c = y.find(k)
            while c >= 0 and (j, c) in usado:
                c = y.find(k, c + 1)
            if c >= 0:
                usado.add((j, c)); cols[i] = c
                break
    # tandas de líneas seguidas (en el orden de lectura) cuya columna no salta más de 8; el margen de una tanda es la columna más repetida
    tanda, margen, prev, k0 = [None] * len(raw), {}, None, 0
    for i, c in enumerate(cols):
        if c is None:
            continue
        if prev is not None and abs(c - prev) > 8:
            k0 += 1
        tanda[i] = k0
        prev = c
    for t in set(x for x in tanda if x is not None):
        cs = [cols[i] for i in range(len(raw)) if tanda[i] == t]
        margen[t] = min(c for c in set(cs) if cs.count(c) == max(cs.count(y) for y in set(cs)))
    out = []
    for i, l in enumerate(raw):
        x = Ln(l)
        x.ind = cols[i] is not None and 2 <= cols[i] - margen[tanda[i]] <= 7
        x.top = tanda[i] is not None and (i == 0 or tanda[i - 1] != tanda[i]) and not any(tanda[j] == tanda[i] for j in range(i))
        out.append(x)
    # fuera el número de página y la cabecera «Lords of Men»
    assert out[0].strip() == str(p), (p, out[0])
    out = out[1:]
    if out and out[0].strip() == 'Lords of Men':
        out = out[1:]
    while out and not out[-1].strip():
        out = out[:-1]
    # las «fi» que el PDF parte de la p. 85 (fi ne, fi ef, signifi cant…) y las letras espaciadas
    fix = []
    for x in out:
        y = Ln(re.sub(r'(?<![A-Za-z])fi (?=[a-z])|(?<=[a-z])fi (?=[a-z])', lambda m: m.group(0).rstrip(), re.sub(r'\bl a n d\b', 'land', x)))
        y.ind, y.top = x.ind, x.top
        fix.append(y)
    return fix


P = {p: pagina(p) for p in range(71, 102)}


def cut(p, a, b=None, desde=0):
    """las líneas de la página p desde la primera que empieza por «a» hasta (sin incluir) la primera que empieza por «b» (o el final);
    con «=» delante, la línea tiene que ser exactamente eso"""
    L = P[p]
    ok = lambda x, y: x.strip() == y[1:] if y.startswith('=') else x.strip().startswith(y)
    i = next((k for k in range(desde, len(L)) if ok(L[k], a)), None)
    assert i is not None, (p, a)
    j = len(L)
    if b is not None:
        j = next((k for k in range(i + 1, len(L)) if ok(L[k], b)), None)
        assert j is not None, (p, b)
    return L[i:j]


# títulos: primera línea -> [(nivel, [líneas], texto)]
H = {}


def titulo(nivel, *lineas, texto=None):
    H.setdefault(lineas[0], []).append((nivel, list(lineas), texto or ' '.join(lineas)))


# --- cap. VI
titulo('h', 'Subinfuedation')
titulo('h', 'The Manor:', 'The Model Fief')
titulo('h', 'Alternatives to the', 'Manor With Demesne')
titulo('h', 'Greater Fiefs')
titulo('h', 'Capital Messuage')
for t in ('Hall', 'Animal Sheds', 'Barns', 'Curtilage', 'Fishponds', 'Granary', 'Kitchen', 'Stackyard'):
    titulo('c', t)
titulo('h', 'Farmland')
for t in ('Arable', 'Meadow', 'Pasture'):
    titulo('c', t)
titulo('h', 'The Lord’s Portion:', 'The Demesne')
for t in ('Market Fair', 'Mills', 'Baking', 'Commons', 'Waste', 'Fisheries and Marshes', 'Woods', 'Parks and Lodges', 'Warrens', 'Mineral Rights'):
    titulo('c', t)
titulo('h', 'Legal Rights and', 'the Manor Court')
titulo('c', 'Entering the Manor')
titulo('c', 'Heriot, Mortuary,', 'and Laity Objects')
titulo('c', 'Tallage')
titulo('h', 'The Manor', 'Court')
for t in ('Procedure of the Court', 'Juries', 'Disputes'):
    titulo('c', t)
titulo('c', 'Disputes Based on', 'Weights and Measures')
titulo('h', 'Fines')
titulo('c', 'Seizure')
titulo('c', 'Sex Taxes: Merchet,', 'Leywrite, Childwrite,', 'and Fines for Celibacy')
titulo('c', 'Fines for Being Fined')
titulo('h', 'Church')
titulo('c', 'Churchyard')
titulo('c', 'Glebe')
titulo('c', 'Church and', 'Priest’s House')
titulo('h', 'Improvement')
for t in ('Assarting', 'Conquest', 'Land Management', 'Marriage', 'Purchase'):
    titulo('c', t)
titulo('h', 'Fief-like', 'Holdings')
titulo('c', 'Allods')
titulo('c', 'Alms and Charities')
titulo('c', 'alMs land', texto='Alms Land')
titulo('c', 'charities', texto='Charities')
titulo('c', 'Towns With', 'Royal Charters')
titulo('c', 'The Simplest Choice:', 'The Happy Peasant')
titulo('c', 'You Don’t Want to be a', 'Swineherd! You Want to See', 'the World!')
titulo('c', 'Noble Villains Provide a', 'Change of Pace')
titulo('c', 'The Church was Sometimes', 'Oppressive')
# --- cap. VII
titulo('h', 'Classes of', 'Peasant')
titulo('c', 'The Unemployed and', 'Day Workers')
titulo('c', 'Famuli and Other', 'Retained Servants')
titulo('c', 'Serf or Villein')
titulo('c', 'Offices for Villeins')
titulo('c', 'Half-free')
titulo('c', 'Free Peasants')
titulo('c', 'Officers')
titulo('h', 'Standard', 'of Living')
titulo('c', 'Housing')
titulo('c', 'Food and Drink')
titulo('h', 'Improvement', 'in Living', 'Standards')
titulo('c', 'Paying Tithes', 'Inadequately')
titulo('c', 'Paying the Lord Less', 'Than You Owe')
titulo('c', 'Paying the Lord Only', 'What You Owe')
titulo('c', 'Not Resting on', 'Holy Days')
titulo('c', 'Perjury on Behalf', 'of Lords')
titulo('c', 'Stealing from Neighbors')
titulo('c', 'Changing Priests', 'Without Permission,', 'or Deducting Tithe', 'for his Flaws')
titulo('c', 'Sexual Abstinence')
titulo('c', 'Working in Old Age')
titulo('c', 'Moving Manor')
titulo('c', 'Not Working Hard')
titulo('c', 'Being Hard on', 'Pilgrims and the Poor')
titulo('h', 'The Gaining', 'of Freedom')
titulo('c', 'Manumission by Lay Lords')
titulo('c', 'Manumission by', 'the Church')
titulo('c', 'Manumission by', 'Membership of a', 'Town’s Guild')
titulo('c', 'Manumission by Force', 'of Crusading Sentiment')
titulo('h', 'The Agricultural', 'Year')
titulo('c', 'Two- or Three-', 'Field Rotation', texto='Two- or Three-Field Rotation')
titulo('c', 'August and September')
for t in ('October', 'November', 'December', 'January', 'February', 'March', 'April', 'May', 'June', 'July'):
    titulo('c', t)


def junta(partes, nuevo):
    """une el final de una línea (que acaba en guion) con la siguiente, o las deja con su guion si es parte de la palabra"""
    a = partes.rstrip()
    resto = re.search(r'([\w’\'-]+)-$', a)
    sig = nuevo.split()[0]
    pal = resto.group(1) if resto else ''
    if (pal, re.match(r'[\w’\'-]+', sig).group(0)) in CONSERVA or (pal.split('-')[-1], re.match(r'[\w’\'-]+', sig).group(0)) in CONSERVA and '-' in pal:
        return a + nuevo
    UNIDOS.append((pal, sig))
    return a[:-1] + nuevo


DEPURA = os.environ.get('LOM_DEPURA')


def parr(L, W=None, debug=''):
    """líneas -> bloques {h}/{c}/{p}: une las líneas de cada párrafo (guion de fin de línea) y los parte donde el PDF pone sangría
    (una línea que abre párrafo y viene tras una que acaba en punto) o tras una línea corta que acaba en punto"""
    debug = debug if DEPURA else ''
    IND = [getattr(x, 'ind', False) for x in L]
    L0 = L
    L = [x.strip() for x in L]
    out, cur, ant, k = [], '', '', 0
    largos = sorted(len(x) for x in L if x)
    W = W if W is not None else (largos[int(len(largos) * 0.85)] if len(largos) >= 6 else 0)

    def cierra():
        nonlocal cur
        if cur:
            out.append({'p': re.sub(r'\s+', ' ', cur).strip()})
            cur = ''
    while k < len(L):
        x = L[k]
        if not x:
            cierra(); ant = ''; k += 1
            continue
        hit = next((t for t in sorted(H.get(x, []), key=lambda t: -len(t[1])) if L[k:k + len(t[1])] == t[1]), None)
        if hit:
            cierra(); out.append({hit[0]: hit[2]}); ant = ''; k += len(hit[1])
            continue
        if cur and debug and getattr(L0[k], 'top', False) and not IND[k] and ant.endswith(TERMINA):
            print('INICIO DE COLUMNA:', debug, repr(ant[-40:]), '|', repr(x[:40]))
        if cur and ((IND[k] and not x.startswith(NOROMPE)) or x.startswith(FUERZA)) and ant.endswith(TERMINA):
            if debug and len(ant) >= W - 3:
                print('SANGRÍA TRAS LÍNEA LARGA:', debug, repr(ant[-40:]), '|', repr(x[:40]))
            cierra()
        elif cur and debug and ant.endswith(TERMINA) and len(ant) < W - 6:
            print('CORTA SIN SANGRÍA:', debug, repr(ant[-40:]), '|', repr(x[:40]))
        if cur and not IND[k] and debug and ant.endswith(TERMINA) and len(ant) >= W - 6 and x[:1].isupper():
            print('POSIBLE UNIÓN:', debug, repr(ant[-40:]), '|', repr(x[:40]))
        if cur:
            cur = junta(cur, x) if cur.endswith('-') and x[:1].islower() else cur + ' ' + x
        else:
            cur = x
        ant = x
        k += 1
    cierra()
    return out


def caja(titulo_, L, ntit=0, debug=''):
    """un recuadro: sus párrafos van en una lista (las primeras ntit líneas son su título, que se da ya hecho)"""
    return {'caja': titulo_, 'p': [b['p'] for b in parr(L[ntit:], debug=debug)]}


def inserta(B, ancla, bloque):
    """pone bloque(s) justo después del párrafo que contiene «ancla» (o al final)"""
    bl = bloque if isinstance(bloque, list) else [bloque]
    if ancla is None:
        return B + bl
    i = next((k for k, b in enumerate(B) if ancla in b.get('p', '')), None)
    assert i is not None, ancla
    return B[:i + 1] + bl + B[i + 1:]


SEC = []


def seccion(id, n, pags, lineas, cajas=(), antes=(), despues=()):
    B = parr(lineas, debug=id)
    for ancla, c in cajas:
        B = inserta(B, ancla, c)
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': list(antes) + B + list(despues)})


# --- recuadros que se repiten en forma ----------------------------------------------------------------------------------
def seed(p, a, b, ntit, titulo_):
    return caja(titulo_, cut(p, a, b), ntit, debug='caja ' + titulo_)




def futbol():
    """el recuadro «Mob Football»: el PDF pone cada viñeta («•») en medio de su texto; cada una empieza en la línea anterior a la viñeta"""
    L = cut(100, 'Story Seed: Mob Football', '=Story Seed: Faerie')[1:]
    marcas = [i for i, x in enumerate(L) if x.strip() == '•']
    ini = [i - 1 for i in marcas]
    intro = parr(L[:ini[0]], debug='futbol')
    out = [b['p'] for b in intro]
    for a, b in zip(ini, ini[1:] + [len(L)]):
        seg = [Ln(x.strip()) for k, x in enumerate(L[a:b]) if x.strip() != '•']
        out.append('• ' + ' '.join(x['p'] for x in parr(seg)))
    return {'caja': 'Story Seed: Mob Football', 'p': out}


# ======================================================================================================== CAPÍTULO VI
seccion('c-feudo', 'El feudo y el manor: tamaños de la tierra', '71-73',
        cut(71, 'Feudal society', 'Knighthood') + cut(72, 'land use in Mythic Europe', 'How Big is a') + cut(73, 'sheep or cattle.', 'Capital Messuage'),
        [('for a fee.', seed(71, 'Knighthood', None, 1, 'Knighthood')),
         ('simply state that the soil', seed(72, 'How Big is a', None, 1, 'How Big is a…?'))],
        antes=[{'h': 'Chapter Six: Manorial Fiefs'}])

seccion('c-mesuage', 'Los edificios del manor (capital messuage)', '73-75',
        cut(73, 'Capital Messuage') + cut(74, 'utilize the income', 'Story Seed: The') + cut(75, 'Some manors’ curtilage', 'Farmland'),
        [('even in small manors', [seed(74, 'Story Seed: The', 'Castles in Lieu', 2, 'Story Seed: The Foundation Charm'),
                                   seed(74, 'Castles in Lieu', None, 2, 'Castles in Lieu of Halls')]),
         (None, seed(75, '=Story Seeds:', None, 2, 'Story Seeds: Dovecotes'))])

seccion('c-tierras', 'Tierras de cultivo, pasto, bosque y bienes del señor', '75-79',
        cut(75, 'Farmland', '=Story Seeds:') + cut(76, 'the price of wool is so high') + cut(77, 'the striplands', 'The Tragedy of the Commons')
        + cut(78, '=Waste', 'Story Seed: Joining') + cut(79, 'forest. This is so unpopular', 'Legal Rights and'),
        [('Villages without greens', seed(77, 'The Tragedy of the Commons', None, 1, 'The Tragedy of the Commons')),
         ('granted charters', seed(78, 'Story Seed: Joining', None, 1, 'Story Seed: Joining The Navy'))])

seccion('c-derechos', 'Derechos del señor: entrada, heriot, mortuary y tallage', '79-80',
        cut(79, 'Legal Rights and') + cut(80, 'as they go', '=The Manor'))

seccion('c-tribunal', 'El tribunal señorial', '80-81',
        cut(80, '=The Manor', 'Story Seed: The Gite') + cut(81, 'court. Other villeins', '=Fines'),
        [('two shillings if the case went against him', seed(80, 'Story Seed: The Gite', None, 1, 'Story Seed: The Gite')),
         ('they get nothing and are fined', [seed(81, 'Tiny Eggs', 'Weight in Gold', 1, 'Story Seeds: Tiny Eggs'), seed(81, 'Weight in Gold', 'Warped Consors', 1, 'Weight in Gold'),
                                              seed(81, 'Warped Consors', None, 1, 'Warped Consors')])])

seccion('c-multas', 'Multas, impuestos del sexo y comercio', '81-82',
        cut(81, '=Fines', '=Story Seeds') + cut(82, 'legally incestuous', '=Church'),
        [(None, [seed(82, 'Story Seed: Fines', '=Story Seed:', 2, 'Story Seed: Fines for the King'), seed(82, '=Story Seed:', '=Trade', 2, 'Story Seed: Tithe of Vis'),
                 seed(82, '=Trade', None, 1, 'Trade')])])

seccion('c-iglesia', 'La Iglesia en el manor', '82-84',
        cut(82, '=Church', 'Story Seed: Fines') + cut(83, 'ments that mark') + cut(84, 'buildings where', '=Improvement'),
        [(None, seed(84, 'Brotherhood of the Black Mask', 'Swift Assarting', 1, 'Story Seeds: Brotherhood of the Black Mask'))])

seccion('c-mejoras', 'Mejoras, compra y feudos asimilables', '84-86',
        cut(84, '=Improvement', '=Story Seeds') + cut(85, 'ing. Conquered land', '=Lords of Men') + cut(86, 'provision of sacraments', 'Story Seed: Catching'),
        [('workforce is dispersed', seed(84, 'Swift Assarting', None, 1, 'Swift Assarting')),
         ('barred from by their gender', seed(86, 'Story Seed: Catching', None, 1, 'Story Seed: Catching Up On Masses'))])

seccion('c-pobreza', 'La pobreza en tu saga', '87',
        cut(87, 'Different troupes', '=Discuss Poverty in Your Saga'), antes=[{'h': 'Discuss Poverty in Your Saga'}])

# ======================================================================================================= CAPÍTULO VII
seccion('c-clases', 'Clases de campesinos', '88-91',
        cut(88, 'Peasant life is unpleasant') + cut(89, 'for the use of land', '=Offices for Villeins') + cut(90, '=Half-free', 'Story Seed: The') + cut(91, 'status upon the partner', '=Officers'),
        [('This, legally speaking, is outside', seed(90, 'Story Seed: The', '=Story Seeds:', 2, 'Story Seed: The Wandering Poor')),
         ('never raised his hand', seed(90, 'The Church', None, 2, 'The Church Supports Serfdom')),
         ('seek land in an assart', [seed(90, '=Story Seeds:', '=Cleaning Up', 2, 'Story Seeds: Famuli Matters'), seed(90, '=Cleaning Up', '=The Church', 1, 'Cleaning Up')])],
        antes=[{'h': 'Chapter Seven: The Peasantry'}])

seccion('c-oficios', 'Oficios y oficiales del manor', '89-91',
        cut(89, '=Offices for Villeins') + cut(90, 'substantial fine to force', '=Half-free') + cut(91, '=Officers', '=Standard'))

seccion('c-vida', 'Nivel de vida: casa, comida y lealtad', '91-93',
        cut(91, '=Standard', '=Story Seed:') + cut(92, 'fire, though', '=Peasant Loyalty') + cut(93, 'Meat is rare', '=Improvement'),
        [('layer of turf', seed(91, '=Story Seed:', None, 2, 'Story Seed: The Rolls')),
         (None, [seed(92, '=Peasant Loyalty', '=Community Loyalty', 1, 'Peasant Loyalty'), seed(92, '=Community Loyalty', '=Flight and Rebellion', 1, 'Community Loyalty'),
                 seed(92, '=Flight and Rebellion', 'Nothing Grows', 1, 'Flight and Rebellion'), seed(92, 'Nothing Grows', None, 2, 'Nothing Grows for the Wicked')])])

seccion('c-pecados1', 'Pecados de mejora (1): diezmos, rentas y descanso', '93-95',
        cut(93, '=Improvement', '=Story Seed:') + cut(94, 'lord simultaneously', 'Story Seed: Claiming') + cut(95, 'ties. Medieval peasants', '=Sexual Abstinence'),
        [('uneconomic tithes are levied', [seed(93, '=Story Seed:', '=The Economics', 2, 'Story Seed: Excommunication'), seed(93, '=The Economics', None, 2, 'The Economics of Tithing')]),
         ('scutage', seed(94, 'Story Seed: Sending', 'Story Seed: Saving', 2, 'Story Seed: Sending Lawyers and Money')),
         ('See the concept of tallage', seed(94, 'Story Seed: Saving', None, 3, 'Story Seed: Saving a Village, or Saving For a Village')),
         ('easy money', seed(95, 'Story Seed: Lying', '=Story Seed:', 2, 'Story Seed: Lying for the Lord')),
         ('neighbor’s crop', seed(95, '=Story Seed:', 'Story Seed: The', 2, 'Story Seed: Deodand Donkey')),
         ('parsimoniously', seed(95, 'Story Seed: The', 'Story Seed: Gift', 2, 'Story Seed: The Bishop’s Mistress')),
         (None, seed(94, 'Story Seed: Claiming', 'Story Seed: Sending', 2, 'Story Seed: Claiming the Covenant'))])

seccion('c-pecados2', 'Pecados de mejora (2): hijos, vejez, huida y pobres', '95-97',
        cut(95, '=Sexual Abstinence', 'Story Seed: Lying') + cut(96, 'by the fire', '=Story Seed:') + cut(97, '=Being Hard on', '=The Gaining'),
        [('considered antisocial', seed(95, 'Story Seed: Gift', None, 2, 'Story Seed: Gift to the Faeries')),
         ('until a more advanced age', seed(96, '=Story Seed:', 'Story Seed: Even', 2, 'Story Seed: Misguided Faeries')),
         ('such licenses are false documents', seed(96, 'Story Seed: Even', 'Story Seed: The', 2, 'Story Seed: Even Demons Have Limits')),
         (None, seed(96, 'Story Seed: The', None, 2, 'Story Seed: The Inn of Good Rest'))])

seccion('c-manumision', 'La manumisión', '97', cut(97, '=The Gaining'))

seccion('c-ano', 'El año agrícola, mes a mes', '98-101',
        cut(98, '=The Agricultural', '=Story Seed: A New Crusade') + cut(99, '=October', 'Story Seeds: Faeries') + cut(100, 'itually clean enough', '=Story Seed: Mob Football')
        + cut(101, 'Many peasants run', '=Story Seed:'),
        [('Cattle are bred in September', [seed(98, '=Story Seed: A New Crusade', '=Richard’s Deed', 1, 'Story Seed: A New Crusade'), seed(98, '=Richard’s Deed', None, 1, 'Richard’s Deed')]),
         ('usually of poultry', seed(99, 'Story Seeds: Faeries', '=Story Seed: Holly and Baby', 1, 'Story Seeds: Faeries at Christmas')),
         ('who are like themselves', seed(99, '=Story Seed: Holly and Baby', None, 1, 'Story Seed: Holly and Baby')),
         ('back to their homes in the morning', futbol()),
         ('spent on a worthy cause', seed(100, '=Story Seed: Faerie', None, 2, 'Story Seed: Faerie Kidnapper')),
         ('There is a feast afterwards', seed(101, '=Story Seed:', '=Story Seed:', 2, 'Story Seed: Rogation Blood')),
         (None, caja('Story Seed: Wake Day', cut(101, '=Story Seed:', None, desde=P[101].index(next(x for x in P[101] if x.strip() == 'Wake Day')) - 1)[2:], debug='Wake Day'))])


def main(modo=''):
    D = {'fuente': FUENTE, 'sec': SEC}
    if modo == 'escribe':
        open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    if modo == 'texto':
        for s in SEC:
            print('\n######', s['id'], s['n'], s['pags'])
            for b in s['bloques']:
                k = next(iter(b))
                if k == 'caja':
                    print('  [CAJA]', b['caja'])
                    for x in b['p']:
                        print('     ', x)
                else:
                    print(' ', k.upper() + ':', b[k])
    print('pestañas:', len(SEC))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    if modo == 'guiones':
        for a, b in sorted(set(UNIDOS)):
            print(a + b, '  <=', a + '-' + ' ' + b)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '')
