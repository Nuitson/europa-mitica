"""«Art & Academe», grupo B «Medicina» (cap. IV «Medicine», pp. 36-66: las facultades, los humores, la complexión, las No-Naturales y las
Contra-Naturales, la enfermedad y su lista, los médicos, la práctica de la medicina, de la cirugía y del boticario) para la página «Arte y
Academia» (js/app/saga/art-academe.js): data/aa-b.json, y la ficha de Gilles de Corbeil para el Bestiario (js/app/saga/bestiarioaab.js).

  python -X utf8 herramientas/aa_b.py

Lee libros/en/aa.pdf con pdftotext -raw (orden del contenido: los recuadros salen al final del texto de la página, con su título; la página del
PDF es la impresa: la 36 del PDF es la 36 del libro), páginas 36 a 66. Cada pestaña dice qué líneas de qué página toma (los recuadros se sacan y
se ponen donde toca); los párrafos que el PDF corta en líneas se unen, se quitan cabeceras y pies, se arreglan las ligaduras rotas del PDF y se
rehacen las listas. Las tablas se montan a mano mirando el texto de la página. Las erratas del libro se copian tal cual. Las etiquetas verticales
del margen («The Human Body», p. 37; «The Concoctions», p. 38) no se copian: son rótulos de la maquetación, no texto.
Texto de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'aa.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'aa-b.json')
SALIDA_JS = os.path.join(RAIZ, 'js', 'app', 'saga', 'bestiarioaab.js')
FUENTE = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
# palabras compuestas que el PDF corta en fin de línea y que conservan su guion
GUION = {'non-naturals', 'contra-naturals', 'non-natural', 'contra-natural', 'extra-marital', 'blood-letting', 'hot-tempered', 'weak-willed', 'self-reliant', 'self-obsessed', 'easy-going', 'book-learner', 'kind-hearted', 'pus-filled', 'blood-filled', 'well-off', 'pre-eminent', 'over-priced', 'life-giving', 'life-threatening', 'easily-grown', 'left-hand', 'right-hand', 'book-learning', 'day-to-day', 'north-west'}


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
    if L and L[0] == 'Art & Academe':
        L = L[1:]
    while L and L[-1] in ('Art & Academe',):
        L.pop()
    return L


P = {p: pdftxt(p) for p in range(36, 67)}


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
    if re.search(r'\d-$', a) and b[:1].isdigit():
        return a + b
    if a.endswith(('Non-', 'Contra-')) and not a.endswith(' -'):
        return a + b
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
        if out and isinstance(b.get('p'), str) and isinstance(out[-1].get('p'), str) and 'caja' not in b and 'caja' not in out[-1] and (not out[-1]['p'].endswith(TERMINA + (')',)) or (out[-1]['p'].endswith(':') and b['p'][:1].islower())) and not b['p'].startswith(('Symptoms:', 'Example:')):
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




def lst(L, patron):
    """líneas -> {'l': [elementos]}: cada línea que casa con el patrón abre un elemento nuevo; las demás lo continúan"""
    pat = re.compile(patron)
    items = []
    for x in L:
        if not x.strip():
            continue
        if pat.match(x) or not items:
            items.append(str(x))
        else:
            items[-1] = junta_renglones(items[-1], str(x))
    return {'l': [re.sub(r'\s+', ' ', t).strip() for t in items]}


def F(*L):
    """una fórmula: las líneas se juntan en una sola"""
    t = ''
    for x in L:
        t = junta_renglones(t, str(x)) if t else str(x)
    return {'f': re.sub(r'\s+', ' ', t).strip()}


def unir(L):
    t = ''
    for x in L:
        t = junta_renglones(t, str(x)) if t else str(x)
    return re.sub(r'\s+', ' ', t).strip()


def fila(L, n):
    """n campos separados por espacios"""
    return L.split()


# ---------------------------------------------------------------------------------------------------- 1. El cuerpo y la facultad natural (pp. 36-37)
seccion('b-facultad', 'Introducción y facultad natural', '36-37', (
    [{'n': 'Chapter Four'}, {'h': 'Medicine'}, {'caja': '', 'p': parrafos(ex(36, 'Medicine is the science', 'The Academic'))}] +
    parr(ex(36, 'The Academic', '=The Natural')) +
    [{'h': 'The Human Body'}, {'h': 'The Natural Faculty'}] +
    parr(ex(36, 'The natural, or vegetative', '=Babies of Hermes')) +
    parr(ex(37, None, 'The Four Humors')) +
    [caja('Babies of Hermes', ex(36, '=Babies of Hermes', '=The Reality of the Humors')[1:]),
     caja('The Reality of the Humors', ex(36, '=The Reality of the Humors')[1:]),
     caja('Story Seed: The True Homunculus', ex(37, '=Story Seed: The True Homunculus', '=Story Seed: A Bitter Harvest')[1:]),
     caja('Story Seed: A Bitter Harvest', ex(37, '=Story Seed: A Bitter Harvest')[1:])]))

# ---------------------------------------------------------------------------------------------------- 2. Los cuatro humores (pp. 37-38)
T_CORR = tabla('Correspondences of the Humors', ['Humor', 'Force', 'Age', 'Season', 'Element', 'Quality', 'Opposition'], [
    ['Blood', 'Digestive', 'Childhood', 'Spring', 'Air', 'Moisture with Heat', 'Melancholy'],
    ['Choler', 'Appetitive', 'Adolescence', 'Summer', 'Fire', 'Heat with Dryness', 'Phlegm'],
    ['Melancholy', 'Retentive', 'Adulthood', 'Autumn', 'Earth', 'Dryness with Cold', 'Blood'],
    ['Phlegm', 'Expulsive', 'Old Age', 'Winter', 'Water', 'Cold with Moisture', 'Choler']])
seccion('b-humores', 'Los cuatro humores', '37-38', (
    parr(ex(37, 'The Four Humors', '=The'), heads=('The Four Humors',)) +
    parr(ex(38, None, 'Correspondences of the Humors'), subs=('Blood', 'Choler', 'Melancholy', 'Phlegm')) + [T_CORR]))

# ---------------------------------------------------------------------------------------------------- 3. Órganos, concocciones y facultades vital y sensitiva (pp. 39-40)
seccion('b-organos', 'Órganos, concocciones y facultades vital y sensitiva', '39-40', (
    parr(ex(39, None, '=The Vital Faculty and Hermetic Limits'), heads=('The Organs|and the Concoctions', 'The Vital|Faculty', 'The Sensitive|Faculty')) +
    parr(ex(40, None, '=Complexion')) +
    [caja('The Vital Faculty and Hermetic Limits', ex(39, '=The Vital Faculty and Hermetic Limits', 'Story Seed: Breath of Life')[1:]),
     caja('Story Seed: Breath of Life', ex(39, 'Story Seed: Breath of Life')[1:])]))

# ---------------------------------------------------------------------------------------------------- 4. Complexión y personalidad (pp. 40-41)
T_FIS = tabla('Physical Qualities of the Four Complexions', ['Characteristic', 'Sanguine', 'Choleric', 'Melancholic', 'Phlegmatic'], [
    ['Stature', 'tall', 'tall', 'short', 'short'],
    ['Build', 'fleshy', 'lean', 'lean', 'fat'],
    ['Hair', 'plentiful, dark', 'plentiful, curly, red or blond', 'sparse, straight, brown', 'sparse, flaxen'],
    ['Pulse', 'great & full', 'swift & strong', 'slow & strong', 'slow & shallow'],
    ['Appetite', 'good', 'weak', 'good', 'weak'],
    ['Digestion', 'quick', 'quick', 'slow', 'slow'],
    ['Urine', 'thick & yellow', 'thin & yellow', 'thin & pale', 'thick & pale'],
    ['Skin Temperature', 'hot & moist', 'hot & dry', 'cold & dry', 'cold & moist'],
    ['Skin Texture', 'smooth & soft', 'rough', 'rough & hard', 'smooth'],
    ['Dreams', 'childish', 'warlike', 'emotional', 'fearful']])
PERS = ex(40, 'Sanguine: Hopeful', 'Complexional Magic')
_pe = lst(PERS, r'^(Sanguine|Choleric|Melancholic|Phlegmatic):')['l']
assert len(_pe) == 4
T_PERS = tabla('Personality Traits for the Four Complexions', ['Complexion', 'Traits'], [[x.split(':', 1)[0], x.split(':', 1)[1].strip()] for x in _pe])
seccion('b-complexion', 'Complexión y personalidad', '40-41', (
    parr(ex(40, '=Complexion', '=Complexion and Personality'), heads=('Complexion',)) +
    parr(ex(40, '=Complexion and Personality', 'Physical Qualities'), subs=('Complexion and Personality',)) +
    parr(ex(41, None, 'States of')) + [T_FIS, T_PERS] +
    [caja('Complexional Magic', ex(40, '=Complexional Magic')[1:])]))

# ---------------------------------------------------------------------------------------------------- 5. Estados de mala salud y las No-Naturales (pp. 41-43)
_cau = lambda t, a, b=None: {'caja': t, 'p': lst(ex(42, a, b)[1:], r'^(Climate|Diet|Exercise|Sleep|Evacuation|Emotions|Sensory Species):')['l']}
_ejer = lst(ex(41, 'Strenuous Exercise:', 'Qualities of Common Foods'), r'^(Strenuous|Mild) Exercise:')['l']
_ali = lst(ex(41, 'Heating & Moistening Foods:'), r'^(Heating|Cooling) & (Moistening|Drying) Foods:')['l']
assert len(_ejer) == 2 and len(_ali) == 4
_estados = ex(43, 'Gaudium (joy', 'A healthy amount')
seccion('b-nonaturales', 'Estados de mala salud y las No-Naturales', '41-43', (
    parr(ex(41, 'States of', '=Forms of Exercise'), heads=('States of|Ill-Health',), subs=('The Non-Naturals', 'Air and Climate', 'Diet', 'Exercise and Rest')) +
    parr(ex(42, None, 'Causes of Moisture'), subs=('Sleep and Wakefulness', 'Retention and|Evacuation of Waste', 'Effects of the Non-Naturals')) +
    parr(ex(43, None, 'Gaudium (joy'), subs=('Emotional States',)) +
    [lst(_estados, r'^(Gaudium|Laetitia|Tristitia|Ira|Timor) \(')] +
    parr(ex(43, 'A healthy amount', 'The Contra-Naturals'), subs=('Sensory Species',)) +
    [{'caja': 'Forms of Exercise', 'p': _ejer}, {'caja': 'Qualities of Common Foods', 'p': _ali},
     _cau('Causes of Moisture', 'Causes of Moisture', 'Causes of Heat'), _cau('Causes of Heat', 'Causes of Heat', 'Causes of Cold'),
     _cau('Causes of Cold', 'Causes of Cold', 'Causes of Dryness'), _cau('Causes of Dryness', 'Causes of Dryness')]))

# ---------------------------------------------------------------------------------------------------- 6. Contra-Naturales y heridas (pp. 43-44)
HER = r'^(Medium|Heavy|Incapacitating)'


def dano(p, a, b, sub):
    """una clase de daño: el título, su texto y la lista de heridas Medium/Heavy/Incapacitating"""
    i = idx(p, a)
    j = idx(p, 'Medium Wounds:', i + 1)
    k = idx(p, b, j + 1)
    return parr(P[p][i:j], subs=(sub,)) + [lst(P[p][j:k], HER)]


seccion('b-heridas', 'Contra-Naturales y heridas', '43-44', (
    parr(ex(43, 'The Contra-Naturals', 'Crushing Damage'), heads=('The Contra-Naturals', 'Injury'), subs=()) +
    dano(43, 'Crushing Damage', 'Optional Rule:', 'Crushing Damage') +
    dano(44, 'Piercing Damage', 'Slashing Damage', 'Piercing Damage') +
    dano(44, 'Slashing Damage', 'Burns and Scalds', 'Slashing Damage') +
    dano(44, 'Burns and Scalds', 'Malformations', 'Burns and Scalds') +
    [caja('Optional Rule: Lasting Consequences of Serious Damage', ex(43, 'Optional Rule:')[2:])]))

# ---------------------------------------------------------------------------------------------------- 7. Malformaciones (pp. 44-45)
seccion('b-malformaciones', 'Malformaciones', '44-45', (
    parr(ex(44, 'Malformations', '=Symptoms'), heads=('Malformations',)) +
    parr(ex(45, None, '=Disease')) +
    [{'caja': 'Flaws Representing Malformations', 'p': lst(ex(44, 'Flaws Representing')[2:], r'^(Minor|Major):')['l']}]))

# ---------------------------------------------------------------------------------------------------- 8. La enfermedad: descripción y contagio (pp. 44-46)
seccion('b-enfermedad', 'La enfermedad: describirla y contagiarse', '44-46', (
    parr(ex(45, '=Disease', 'Severity:'), heads=('Disease',), subs=('Describing a Disease',)) +
    [lst(ex(45, 'Severity:', '=Demons of Disease') + ex(46, None, '=Contracting a Disease'), r'^(Severity|Interval|Stable Ease Factor|Improvement Ease Factor):')] +
    parr(ex(46, '=Contracting a Disease', 'Disease Avoidance roll:'), subs=('Contracting a Disease',)) +
    [F(*ex(46, 'Disease Avoidance roll:', 'Ease Factor:')), F(*ex(46, 'Ease Factor:', 'If this roll succeeds'))] +
    parr(ex(46, 'If this roll succeeds', 'Disease Progression')) +
    [caja('Symptoms', ex(44, '=Symptoms', 'Flaws Representing')[1:]),
     caja('Demons of Disease', ex(45, '=Demons of Disease')[1:])]))

# ---------------------------------------------------------------------------------------------------- 9. Progresión, recuperación, crisis y gravedad (pp. 46-47)
T_DIS = tabla('Disease Table', ['Disease', 'Base Severity', 'Disease Penalty'], [
    ['Minor', '6', '–1'], ['Serious', '9', '–3, or a Minor Flaw'], ['Major', '12', '–5, or a Major Flaw'], ['Critical', '15', 'May not take any action']])
T_MOD = tabla('Modifiers to Severity', ['Circumstance', 'Modifier'], [
    ['Interval: Week', '0'], ['Interval: Month', '+1'], ['Interval: Season', '+3'], ['Interval: Lifelong', '+10'],
    ['Stable Ease Factor: 4', '–1'], ['Stable Ease Factor: 6', '0'], ['Stable Ease Factor: 9', '+1'], ['Stable Ease Factor: 12', '+3'],
    ['Improvement Ease Factor: 10', '–1'], ['Improvement Ease Factor: 12', '0'], ['Improvement Ease Factor: 15', '+1'], ['Improvement Ease Factor: 18', '+3']])
seccion('b-progresion', 'Progresión, recuperación, crisis y gravedad', '46-47', (
    parr(ex(46, 'Disease Progression', 'Disease Table'), heads=('Disease Progression|and Recovery',)) +
    parr(ex(47, None, 'Disease Recovery Roll:')) +
    [F(*ex(47, 'Disease Recovery Roll:', 'Ease Factor:')), F(*ex(47, 'Ease Factor:', '* See Treatment')), {'n': unir(ex(47, '* See Treatment', 'Crises'))}] +
    parr(ex(47, 'Crises', 'Some Common Diseases'), heads=('Crises', 'Calculating the|Severity of a Disease')) + [T_DIS, T_MOD]))

# ---------------------------------------------------------------------------------------------------- 10. Haz tu propia peste (p. 46)
seccion('b-plaga', 'Haz tu propia peste', '46', [{'caja': 'Make Your Own Plague', 'p': parrafos(ex(46, '=Make Your Own Plague')[1:])}])

# ---------------------------------------------------------------------------------------------------- 11-13. Enfermedades comunes (pp. 47-51)
NOMBRES_ENF = ['The Ague', 'Anal Fistula', 'Apoplexy', 'Bloody Flux', 'Chaudepysse', 'Childbed Fever', 'Coryza', 'Diabetes', 'Erysipelas', 'The Falling Evil',
               'Febris Semitertiana', 'Gangrene', 'Garotillo', 'Leprosy', 'Leprosy, Hermetic', 'Phimosis', 'Phthisis', 'Pneumonia', 'Quinsy', 'Rabies',
               'Saint Anthony’s Fire', 'Scrofula', 'Stones', 'Suffusio', 'Tumor, Consumptive', 'Variola', 'Worms']
DISEASES = []      # para comprobar las cifras de la calculadora: (nombre, descripción de la gravedad, estable, mejora, intervalo)


def enf(L):
    """las enfermedades de una lista de líneas -> bloques: el nombre, su ficha (dos líneas) y su texto"""
    pos = [i for i, x in enumerate(L) if str(x) in NOMBRES_ENF]
    out = []
    for n, i in enumerate(pos):
        fin = pos[n + 1] if n + 1 < len(pos) else len(L)
        c = L[i + 1:fin]
        k = next(j for j, x in enumerate(c) if x.startswith('Stable:'))
        cab = unir(c[:k])
        out += [{'c': str(L[i])}, {'f': cab}, {'f': str(c[k])}]
        trozos, cur = [], []
        for x in c[k + 1:]:
            if x.startswith('Symptoms:') and cur:
                trozos.append(cur); cur = []
            cur.append(x)
        trozos.append(cur)
        for t in trozos:
            out += parr(t)
        DISEASES.append((str(L[i]), cab, str(c[k])))
    return out


M47 = ex(47, 'Some Common Diseases', 'Story Seed: A Bitter')[1:]
M48 = P[48]
seccion('b-enf-a', 'Enfermedades comunes (I): del ague a la febris', '47-48', (
    [{'h': 'Some Common Diseases'}] + enf(M47 + M48) +
    [caja('Story Seed: A Bitter Disease', parrafos(ex(47, 'Story Seed: A Bitter', 'Story Seed: Magical')[2:])),
     caja('Story Seed: Magical Contagion', parrafos(ex(47, 'Story Seed: Magical')[2:]))]))
L49 = ex(49, None, 'Story Seed:') + ex(50, None, 'Setting Up Business')
_c = L49.index('Saint Anthony’s Fire')
seccion('b-enf-b', 'Enfermedades comunes (II): de la gangrena a la rabia', '49-50', (
    enf(L49[:_c]) + [caja('Story Seed: Hermetic Leprosy', parrafos(ex(49, 'Story Seed:')[2:]))]))
L51 = ex(51, None, 'Other Diseases')
seccion('b-enf-c', 'Enfermedades comunes (III) y otras', '50-51', (
    enf(L49[_c:] + L51) +
    parr(ex(51, 'Other Diseases', 'The Physicians'), subs=('Other Diseases',))))

# ---------------------------------------------------------------------------------------------------- ficha de personaje (Gilles de Corbeil, p. 51)
ROT = ('Characteristics:', 'Size:', 'Age:', 'Decrepitude:', 'Confidence Score:', 'Virtues and Flaws:', 'Personality Traits:', 'Reputations:', 'Combat:',
       'Dodge:', 'Soak:', 'Fatigue Levels:', 'Wound Penalties:', 'Abilities:', 'Appearance:')
FICHAS = []      # [{id, nombre, pag, campos [rótulo: texto], prosa [párrafos], sec}]


def campos(L):
    """líneas de una ficha -> [texto]; cada línea que empieza con un rótulo abre un campo nuevo; las demás continúan el anterior"""
    out = []
    for x in L:
        if x.startswith(ROT):
            out.append(str(x))
        else:
            out[-1] = junta_renglones(out[-1], str(x))
    return [re.sub(r'\s+', ' ', x).strip() for x in out]


def ficha(id, nombre, pag, L, prosa=(), sec=''):
    f = campos(L)
    FICHAS.append({'id': id, 'nombre': nombre, 'pag': pag, 'campos': f, 'prosa': list(prosa), 'sec': sec})
    # la ficha está en el Bestiario (bestiarioaab.js, con su texto en «notas»): en el libro queda solo la nota
    return {'n': '[Ficha en el Bestiario (reino mundano): ' + nombre + ', p. ' + str(pag) + ']'}


_g = ex(51, '=Gilles de Corbeil')[1:]
_gi = next(i for i, x in enumerate(_g) if x.startswith('Gilles de Corbeil, or Aegidius'))
GILLES = ficha('aa-gilles-de-corbeil', 'Gilles de Corbeil', 51, _g[:_gi], parrafos(_g[_gi:]), sec='medicos')

# ---------------------------------------------------------------------------------------------------- 14. Los médicos (pp. 50-53)
seccion('b-medicos', 'Los médicos: medicus y jerarquía', '50-53', (
    parr(ex(51, 'The Physicians', '=Gilles de Corbeil'), heads=('The Physicians',)) +
    parr(ex(52, None, '=Formally Trained Physician Characters'), subs=('The Medicus',)) +
    parr(ex(53, None, '=The Chirurgeon')) +
    [GILLES,
     caja('Setting Up Business', ex(50, '=Setting Up Business')[1:]),
     caja('Formally Trained Physician Characters', ex(52, '=Formally Trained Physician Characters', '=Female and Non-Christian Physicians')[1:]),
     caja('Female and Non-Christian Physicians', ex(52, '=Female and Non-Christian Physicians')[1:])]))

# ---------------------------------------------------------------------------------------------------- 15. El cirujano, los órdenes sagradas y el boticario (pp. 53-54)
seccion('b-cirujano', 'El cirujano, las órdenes sagradas y el boticario', '53-54', (
    parr(ex(53, '=The Chirurgeon', 'Physicians in'), heads=('The Chirurgeon',)) +
    parr(ex(53, 'Physicians in', '=Purifying Touch and Immunity'), heads=('Physicians in|Holy Orders',)) +
    parr(ex(54, None, '=Recovery Modifiers'), heads=('The Apothecary',)) +
    [caja('Purifying Touch and Immunity', ex(53, '=Purifying Touch and Immunity')[1:])]))

# ---------------------------------------------------------------------------------------------------- 16. El empiricus y la herbolaria (pp. 54-55)
seccion('b-empirico', 'El empiricus, el barbero-cirujano y la herbolaria', '54-55', (
    parr(ex(54, 'The Empiricus', '=Recovery Modifiers'), heads=('The Empiricus',)) +
    parr(ex(55, None, 'New Virtues'), heads=('The Herbwife',)) +
    [caja('Empiricus Characters', ex(55, '=Empiricus Characters')[1:])]))

# ---------------------------------------------------------------------------------------------------- 17. Nuevas Virtudes y Defecto (pp. 55-56)
VIRT = {}
_v = {'Herbalism': ex(55, 'Herbalism', 'Physician of Salerno')[2:],
      'Physician of Salerno': ex(55, 'Physician of Salerno', '=Empiricus Characters')[2:] + ex(56, None, 'Magister in Medicina'),
      'Magister in Medicina': ex(56, 'Magister in Medicina', 'New Flaw')[2:],
      'Surgical Empiricus': ex(56, 'Surgical Empiricus', 'The Practice')[2:]}
_tipo = {'Herbalism': ex(55, 'Herbalism')[1], 'Physician of Salerno': ex(55, 'Physician of Salerno')[1], 'Magister in Medicina': ex(56, 'Magister in Medicina')[1],
         'Surgical Empiricus': ex(56, 'Surgical Empiricus')[1]}
for _k, _l in _v.items():
    VIRT[_k] = parrafos(_l)
TIPO_VIRT = {k: str(v) for k, v in _tipo.items()}
assert TIPO_VIRT == {'Herbalism': 'Minor, General', 'Physician of Salerno': 'Minor, General', 'Magister in Medicina': 'Major, Social Status', 'Surgical Empiricus': 'Minor, Social Status'}, TIPO_VIRT


def virtud(n):
    return [{'c': n}, {'f': TIPO_VIRT[n]}] + [{'p': t} for t in VIRT[n]]


seccion('b-virtudes', 'Nuevas Virtudes y un Defecto', '55-56', (
    [{'h': 'New Virtues'}] + virtud('Herbalism') + virtud('Physician of Salerno') + virtud('Magister in Medicina') + [{'h': 'New Flaw'}] + virtud('Surgical Empiricus')))

# ---------------------------------------------------------------------------------------------------- 18. Modificadores de recuperación y Habilidades (p. 54)
RM = ex(54, '=Recovery Modifiers')
T_REC = tabla('Recovery Modifiers', ['Condition', 'Mod'], [
    ['Poor or unsanitary living conditions, e.g. barn or typical town house', '–1'], ['Average conditions, e.g. a clean, warm room', '0'],
    ['Wealthy conditions or dedicated infirmary', '+1'], ['Diet of a typical peasant', '–1'], ['Diet of typical town person or covenfolk', '0'],
    ['Diet of typical noble or magus', '+1'], ['Routinely active throughout healing period*', '–1'], ['No chirurgical instruments (Chirurgy rolls only)', '–3'],
    ['No medicinal herbs (Medicine rolls only)', '–3'], ['Chirurgy or Medicine performed on self', '–3']])
seccion('b-recuperacion', 'Modificadores de recuperación y Habilidades', '54', [
    caja('Recovery Modifiers', RM[1:RM.index('Condition\tMod')]), T_REC, {'n': unir(ex(54, '* As much as', 'Specialties for'))},
    caja('Specialties for Medicine', ex(54, 'Specialties for', 'Profession Apothecary')[2:]),
    caja('Profession Apothecary', ex(54, '=Profession Apothecary')[1:])])

# ---------------------------------------------------------------------------------------------------- 19. La práctica de la medicina (pp. 56-57)
SA = ex(56, '=Seasonal Activities')[1:]
_b1 = next(i for i, x in enumerate(SA) if x.startswith('• '))
_b2 = next(i for i, x in enumerate(SA) if x.startswith('The following activities'))
_b3 = next(i for i, x in enumerate(SA) if i > _b2 and x.startswith('• '))
_it = lambda L: lst(L, r'^• ')['l']
SEASONAL = parrafos(SA[:_b1]) + _it(SA[_b1:_b2]) + parrafos(SA[_b2:_b3]) + _it(SA[_b3:])
seccion('b-practica', 'La práctica de la medicina', '56-57', (
    parr(ex(56, 'The Practice', '=Epidemiology and the Prognosis Total'), heads=('The Practice|of Medicine',)) +
    parr(ex(57, None, 'Diagnosis and Prognosis'), subs=('Treatment of Disease',)) +
    [caja('Epidemiology and the Prognosis Total', ex(56, '=Epidemiology and the Prognosis Total', '=Magical Assistance to Disease Recovery Rolls')[1:]),
     caja('Magical Assistance to Disease Recovery Rolls', ex(56, '=Magical Assistance to Disease Recovery Rolls', '=Seasonal Activities')[1:]),
     {'caja': 'Seasonal Activities', 'p': SEASONAL}]))

# ---------------------------------------------------------------------------------------------------- 20. Diagnóstico y pronóstico (pp. 57-58)
seccion('b-diagnostico', 'Diagnóstico y pronóstico', '57-58', (
    parr(ex(57, 'Diagnosis and Prognosis', '=Medical Magic'), heads=('Diagnosis and Prognosis',)) +
    parr(ex(58, None, 'Prognosis Total:')) +
    [F(*ex(58, 'Prognosis Total:', 'Ease Factor:')), F(*ex(58, 'Ease Factor:', 'Modifiers to Prognosis Total:')),
     {'f': 'Modifiers to Prognosis Total:'}, {'f': 'Diet modifier + Living Conditions Modifier'}, {'f': 'Medication modifier + Profession: Apothecary (maximum 3)'},
     {'f': 'Surgery modifier + Chirurgy (maximum 3)'}] +
    parr(ex(58, 'To receive the benefit', 'Therapy')) ))

# ---------------------------------------------------------------------------------------------------- hechizos y guías (para el catálogo)
SPELLS = []         # {n, tec, forma, nivel, rango, desc, base, pag}
GUIAS = {}          # (tec, forma) -> [(nivel, texto)]


def hechizo(nombre, L, pag):
    """L: 'Rego Corpus 10', 'R: Eye, D: Mom, T: Ind', el texto y '(Base ...)'"""
    m = re.match(r'^(Creo|Intellego|Muto|Perdo|Rego) (\w+) (\d+)$', str(L[0]))
    assert m, L[0]
    assert str(L[1]).startswith('R: '), L[1]
    SPELLS.append({'n': nombre, 'tec': m.group(1), 'forma': m.group(2), 'nivel': int(m.group(3)), 'rango': str(L[1]), 'desc': ' '.join(parrafos(L[2:-1])),
                   'base': str(L[-1]), 'pag': pag})
    return {'caja': nombre, 'p': [str(L[0]), str(L[1])] + parrafos(L[2:-1]) + [str(L[-1])]}


def niveles(L):
    """una lista «Level N: texto» -> {'l': [...]}"""
    return lst(L, r'^Level \d+:')


def guia(tec, forma, L):
    d = lst(L, r'^Level \d+:')['l']
    GUIAS.setdefault((tec, forma), [])
    for x in d:
        m = re.match(r'^Level (\d+): (.*)$', x)
        GUIAS[(tec, forma)].append((int(m.group(1)), m.group(2)))
    return {'l': d}


# ---------------------------------------------------------------------------------------------------- 21. Magia médica (p. 57)
MM = ex(57, '=Medical Magic')[1:]


def mm(a, b=None):
    i = next(k for k, x in enumerate(MM) if x.startswith(a))
    j = len(MM) if b is None else next(k for k, x in enumerate(MM) if k > i and x.startswith(b))
    return MM[i:j]


seccion('b-magia-medica', 'Magia médica', '57', (
    [{'h': 'Medical Magic'}] + parr(mm('The same Creo', 'Gentle Touch')) +
    [lst(mm('Gentle Touch', 'Rego Corpus spells can'), r'^(Gentle Touch of|Restoration of|The Physician’s Eye:|Revealed Flaws|Curse of the Leprous Flesh:|Incantation of the|Curse of the Unportended)')] +
    parr(mm('Rego Corpus spells can', 'New Creo Corpus Guidelines')) +
    [{'c': 'New Creo Corpus Guidelines'}, guia('Creo', 'Corpus', mm('Level 15:', 'New Perdo')),
     {'c': 'New Perdo Corpus Guidelines'}, guia('Perdo', 'Corpus', mm('Level 5: Inflict', 'New Rego')),
     {'c': 'New Rego Corpus Guidelines'}, guia('Rego', 'Corpus', mm('Level 3: Invoke', 'Gift of the Tortured Bowels')),
     hechizo('Gift of the Tortured Bowels', mm('Rego Corpus 10'), 57)]))

# ---------------------------------------------------------------------------------------------------- 22. Terapia y prevención (pp. 58-59)
T_REG = tabla('Regimens and Covenants: Inhabitant points', ['Change in Living Conditions Modifier', 'Multiplier to Inhabitant Pts.'], [
    ['Increased to +1', 'x1.5'], ['Increased to +2', 'x2'], ['Increased to +3 or more', 'x2.5']])
T_RGM = tabla('Regimens', ['Clients', 'Bonus to Living Conditions Modifier', 'Minimum Medicine'], [
    ['Physician’s (Medicine x 5)', '+1', '1'], ['Physician’s Medicine', '+2', '4'], ['Single Client', '+3', '7']])
_rc = ex(58, '=Regimens and Covenants')[1:]
_rt = next(i for i, x in enumerate(_rc) if x.startswith('Change in Living'))
_rc_fin = next(i for i, x in enumerate(_rc) if x.startswith('The cost applies'))
_e59 = ex(59, 'Each physician can only', 'The Practice')
_eb = next(i for i, x in enumerate(_e59) if x.startswith('• '))
seccion('b-terapia', 'Terapia y prevención: los regímenes', '58-59', (
    parr(ex(58, 'Therapy', 'Disease Recovery Total:'), heads=('Therapy',)) +
    [F(*ex(58, 'Disease Recovery Total:', '* Medicine may only')), {'n': unir(ex(58, '* Medicine may only', 'Prevention of Disease'))}] +
    parr(ex(58, 'Prevention of Disease', '=Regimens and Covenants'), subs=('Prevention of Disease',)) +
    parr(ex(59, None, 'Clients = Physician’s (Medicine x 5)')) + [T_RGM] +
    parr(_e59[:_eb]) + [{'l': [x[2:] for x in lst(_e59[_eb:], r'^• ')['l']]}] +
    [caja('Regimens and Covenants', parrafos(_rc[:_rt])), T_REG, caja('', parrafos(_rc[_rt + 5:]))]))

# ---------------------------------------------------------------------------------------------------- 23. La práctica de la cirugía (pp. 59-60)
seccion('b-cirugia', 'La práctica de la cirugía: flebotomía y cauterio', '59-60', (
    parr(ex(59, 'The Practice', '=Specialties for'), heads=('The Practice|of Chirurgy',)) +
    parr(ex(60, None, '=Chirurgical Magic'), subs=('Phlebotomy and Cautery',)) +
    [caja('Specialties for Chirurgy', ex(59, '=Specialties for')[2:])]))

# ---------------------------------------------------------------------------------------------------- 24. Magia quirúrgica (p. 60)
_cm = ex(60, '=Chirurgical Magic')[1:]


def cm(a, b=None):
    i = next(k for k, x in enumerate(_cm) if x.startswith(a))
    j = len(_cm) if b is None else next(k for k, x in enumerate(_cm) if k > i and x.startswith(b))
    return _cm[i:j]


seccion('b-magia-cirugia', 'Magia quirúrgica', '60', (
    [{'h': 'Chirurgical Magic'}] + parr(cm('Hermetic magic is very', 'New Creo Corpus')) +
    [{'c': 'New Creo Corpus Guidelines'}, guia('Creo', 'Corpus', cm('Level 1:', 'New Rego')), {'c': 'New Rego Corpus Guidelines'}] +
    parr(cm('Wounds inflicted with', 'Level 5:')) + [guia('Rego', 'Corpus', cm('Level 5: Perform', 'Blessed Relief')),
     hechizo('Blessed Relief of the Benighted Reins', cm('Rego Corpus 25', 'Sever the Unwanted Limb'), 60),
     hechizo('Sever the Unwanted Limb', cm('Sever the Unwanted Limb')[1:], 60)]))

# ---------------------------------------------------------------------------------------------------- 25. Cirugía: operaciones (p. 61)
T_CIR = tabla('Surgical Procedures', ['Surgical Procedure', 'Ease Factor', 'Wound Inflicted'], [
    ['Phlebotomy', '3', '1 FL'], ['Cautery and cupping', '4', '1 FL'], ['Removing a rotten tooth', '6', '1 LW'], ['Opening tonsils to cure quinsy', '9', '1 LW'],
    ['Couching a cataract', '9', '1 LW'], ['Trepanation', '12', '1 LW'], ['Caesarian delivery (see Midwifery, below)', '9', '1 MW'],
    ['Removing a gall stone or fistula', '9', '1 MW'], ['Removing a cold or hot tumor', '12', '1 MW'], ['Removing a consumptive tumor', '15', '1 MW']])
seccion('b-operaciones', 'Cirugía: las operaciones', '61', (
    parr(ex(61, None, 'Surgery Roll:'), heads=('Surgery',)) +
    [F(*ex(61, 'Surgery Roll:', 'Surgical\t')), T_CIR, ] + [{'n': x} for x in lst(ex(61, 'FL = ', 'Treatment of Wounds'), r'^(FL|LW|MW) =')['l']]))

# ---------------------------------------------------------------------------------------------------- 26. Tratamiento de heridas, primeros auxilios y cuidados paliativos (pp. 61-62)
T_INT = tabla('Consequences of Surgical Intervention', ['Wound', 'Consequences of Surgical Intervention'], [
    ['Light', 'Make an immediate Aging roll'], ['Medium', 'Acquire two aging points in a Characteristic appropriate to the type of wound'],
    ['Heavy', 'Gain a Minor Flaw appropriate to the type of wound'], ['Incapacitating', 'Gain a Major Flaw appropriate to the type of wound']])
T_LOC = tabla('Aging points and Flaws by location of the wound', ['Location', 'Major Flaw', 'Minor Flaws', 'Characteristics'], [
    ['Head', 'Blind, Deaf, Mute', 'Disfigured, Missing Eye, Missing Ear', 'Int, Per, Com, Pre'],
    ['Torso', 'Crippled, Enfeebled', 'Disfigured, Fragile Constitution', 'Sta, Str'],
    ['Limbs', 'Crippled, No Hands', 'Disfigured, Lame, Missing Hand, Palsied Hands', 'Dex, Qik']])
seccion('b-tratamiento', 'Tratamiento de heridas, primeros auxilios y cuidados', '61-62', (
    parr(ex(61, 'Treatment of Wounds', 'Wound Recovery Total:'), heads=('Treatment of Wounds',)) +
    [F(*ex(61, 'Wound Recovery Total:', 'First Aid'))] +
    parr(ex(61, 'First Aid', 'First Aid Bonus to Wound Recovery:'), subs=('First Aid',)) +
    [F(*ex(61, 'First Aid Bonus to Wound Recovery:', 'First Aid Roll:')), F(*ex(61, 'First Aid Roll:'))] +
    parr(ex(62, 'Palliative Care', 'Palliative Care Bonus to Wound Recovery:'), subs=('Palliative Care',)) +
    [F(*ex(62, 'Palliative Care Bonus to Wound Recovery:', 'Surgical Intervention'))] +
    parr(ex(62, 'Surgical Intervention', 'Wound\t'), subs=('Surgical Intervention',)) + [T_INT] +
    parr(ex(62, 'Aging points and Flaws', 'Head')) + [T_LOC]))

# ---------------------------------------------------------------------------------------------------- 27. Partería y enfermeras (pp. 62-63)
seccion('b-parteria', 'Partería y enfermeras', '62-63', (
    parr(ex(62, 'Midwifery', '=Nurses'), subs=('Midwifery',)) +
    parr(ex(63, 'are made every 2 hours', 'The Practice of')) +
    [caja('Nurses', ex(62, '=Nurses')[1:])]))

# ---------------------------------------------------------------------------------------------------- 28. La práctica del boticario y los medicamentos (pp. 63-64)
_ap = ex(63, 'The Practice of') + P[64][:idx(64, '=Medicinals')]
_m = ex(64, '=Medicinals', '=Poisons')
_mb = next(i for i, x in enumerate(_m) if x.startswith('• '))
_mc = next(i for i, x in enumerate(_m) if x.startswith('Medicinals of the first degree'))
seccion('b-botica', 'La práctica del boticario y los medicamentos', '63-64', (
    parr(_ap, heads=('The Practice of|the Apothecary',)) +
    parr(_m[:_mb], subs=('Medicinals',)) + [{'l': [x[2:] for x in lst(_m[_mb:_mc], r'^• ')['l']]}] + parr(_m[_mc:])))

# ---------------------------------------------------------------------------------------------------- 29. Ingredientes y componentes de venenos (p. 63)
_ig = ex(63, '=Commonly Used Ingredients', '=Example Components')[1:]
_ig0 = next(i for i, x in enumerate(_ig) if re.match(r'^[A-Z][A-Za-z ,]*? \((hot|cold|moist|dry) \d', x))
INGR = []
for _x in lst(_ig[_ig0:], r'^[A-Z][A-Za-z ,]*? \((hot|cold|moist|dry) \d')['l']:
    _m2 = re.match(r'^(.*?) \(((?:hot|cold|moist|dry)[^)]*)\),? ?(.*)$', _x)
    assert _m2, _x
    INGR.append([_m2.group(1), _m2.group(2), _m2.group(3)])
assert len(INGR) == 28, len(INGR)
_pz = lst(ex(63, '=Example Components', 'are made every 2 hours')[2:], r'^(Hot|Cold|Dry|Moist):')['l']
assert len(_pz) == 4
seccion('b-ingredientes', 'Ingredientes comunes y componentes de venenos', '63', [
    caja('Commonly Used Ingredients', parrafos(_ig[:_ig0])),
    tabla('Commonly Used Ingredients', ['Ingredient', 'Qualities and ruling planet', 'Effects'], INGR),
    tabla('Example Components of Poisons', ['Quality', 'Components'], [[x.split(':', 1)[0], x.split(':', 1)[1].strip()] for x in _pz])])

# ---------------------------------------------------------------------------------------------------- 30. Venenos (pp. 64-65)
_vn = ex(64, '=Poisons', '=Pharmacy')
_vi = next(i for i, x in enumerate(_vn) if x.startswith('Using one mouse'))
_vf = next(i for i, x in enumerate(_vn) if x.startswith('Any substance that is hot'))
seccion('b-venenos', 'Venenos', '64-65', (
    [{'h': 'Poisons'}, {'caja': '', 'p': parrafos(_vn[_vi:_vf])}] +
    parr(_vn[_vf:] + ex(65, None, 'The Apothecary’s Store'))))

# ---------------------------------------------------------------------------------------------------- 31. Farmacia: preparados y conservación (p. 64)
T_PRES = tabla('Preservation', ['Duration', 'Ease Factor'], [['Weeks', '3'], ['Months', '6'], ['Seasons', '9'], ['Years', '12'], ['Decades', '15'], ['Indefinitely', '18']])
seccion('b-farmacia', 'Farmacia: preparados y conservación', '64', (
    parr(ex(64, '=Pharmacy', 'Duration'), heads=('Pharmacy',)) + [T_PRES] + parr(ex(64, 'If the preserved item'))))

# ---------------------------------------------------------------------------------------------------- 32. La tienda del boticario y la magia de la botica (pp. 65-66)
_t65 = ex(65, 'The Apothecary’s Store')
_tb = next(i for i, x in enumerate(_t65) if x.startswith('• '))
_tc = next(i for i, x in enumerate(_t65) if x.startswith('An apothecary who wishes'))
_mod = ex(66, 'Situation: Apothecary', '* No broader')
T_BUS = tabla('Modifiers to Ease Factor for searching', ['Situation', 'Modifier'], [
    [_mod[i].split(': ', 1)[1], _mod[i + 1].split(': ', 1)[1]] for i in range(0, len(_mod), 2)])
assert len(T_BUS['tabla']['filas']) == 5, T_BUS
_pt = ex(66, '=Conjuration of Wild Thyme')
seccion('b-tienda', 'La tienda del boticario y la magia de la botica', '65-66', (
    parr(ex(65, 'The Apothecary’s Store', 'Labor Points per Eligible Season:'), heads=('The Apothecary’s Store',)) +
    [F(*ex(65, 'Labor Points per Eligible Season:', 'The Wealth Multiplier'))] +
    parr(_t65[next(i for i, x in enumerate(_t65) if x.startswith('The Wealth Multiplier')):_tb]) +
    [{'l': [x[2:] for x in lst(_t65[_tb:_tc], r'^• ')['l']]}] +
    parr(_t65[_tc:] + ex(66, None, 'Search for Ingredients:')) +
    [F(*ex(66, 'Search for Ingredients:', 'Modifiers to Ease Factor')), T_BUS] +
    [{'n': x} for x in lst(ex(66, '* No broader', 'Pharmacy Magic'), r'^\*')['l']] +
    [{'h': 'Pharmacy Magic'}] + parr(ex(66, 'Creo magic can be used', '=Conjuration of Wild Thyme')) +
    [hechizo('Conjuration of Wild Thyme', _pt[1:], 66)]))


# ---------------------------------------------------------------------------------------------------- la ficha del Bestiario (js/app/saga/bestiarioaab.js)
def num(s):
    return int(s.replace('–', '-').replace('−', '-').replace('+', ''))


def js(x):
    return json.dumps(x, ensure_ascii=False)


CAR = ['Int', 'Per', 'Pre', 'Com', 'Str', 'Sta', 'Dex', 'Qik']


def entrada(f):
    d = {c.split(':')[0]: c.split(':', 1)[1].strip() for c in f['campos'] if ':' in c}
    car = []
    for k in CAR:
        m = re.search(r'\b' + k + r' ([+–\-−]?\d+)', d['Characteristics'])
        assert m, (f['nombre'], k)
        car.append(num(m.group(1)))
    atq = []
    for x in f['campos']:
        m = re.match(r'^(Dodge): Init ([^,]+), Attack ([^,]+), Defense ([^,]+), Damage (.+)$', x)
        if m:
            a = {'n': m.group(1), 'ini': m.group(2), 'ata': m.group(3), 'def': m.group(4), 'dan': m.group(5)}
            for k in ('ini', 'ata', 'def', 'dan'):
                a[k] = 'n/a' if a[k] == 'n/a' else num(a[k])
            atq.append(a)
    hab = []
    for m in re.finditer(r'([A-Z][A-Za-z&: ]+?) (\d+)(\+\d+)? \(([^)]*)\)', d['Abilities']):
        hab.append({'n': m.group(1).strip(), 'v': int(m.group(2)), 'esp': m.group(4) + ('; ' + m.group(3) if m.group(3) else '')})
    return d, car, atq, hab


def fichas_js():
    L = ['/* Ficha de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), para añadirla a la saga desde el Bestiario (bestiarioasist.js):',
         '   Gilles de Corbeil (cap. IV, p. 51), el médico del rey de Francia. Una entrada es como las de bestiarioprovenza.js, { id, sec, pag, reino, nombre,',
         '   concepto, tam, car, c }, con sec la sección del libro y pag su página impresa. El texto de la ficha es el del libro, literal y en inglés (nombres,',
         '   Virtudes y Defectos, Habilidades y especialidades); solo las etiquetas del Bestiario (Aguante, Ataq., Def., etc.) salen en español. Sin Poder: reino',
         "   '' (el reino mundano). Lo genera herramientas/aa_b.py a partir de libros/en/aa.pdf. */",
         '',
         "const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });",
         '',
         "export const AAB_LIBRO = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), ficha literal en inglés';",
         'export const AAB_SECS = [',
         '  ["medicos", "Los médicos", "Capítulo IV, p. 51: Gilles de Corbeil, archiater del rey Felipe Augusto de Francia."],',
         '];', '', 'export const AAB = [']
    for f in FICHAS:
        d, car, atq, hab = entrada(f)
        conf = d['Confidence Score']
        resto = ' · '.join(x for x in f['campos'] if x.startswith(('Virtues and Flaws:', 'Wound Penalties:')))
        edad = d['Age'] + '; Decrepitude ' + d['Decrepitude']
        e = ('  { id: %s, sec: %s, pag: %d, reino: \'\', nombre: %s, concepto: %s, tam: %d, car: C(%s),\n'
             '    c: { reino: \'\', poder: 0, forma: "", animal: false, edad: %s, confianza: %s, aguante: %d, fatiga: %s, carga: "",\n'
             '      ataques: %s,\n      habilidades: %s,\n      poderes: [],\n      cualidades: %s, rasgos: %s, reputaciones: %s, equipo: "", vis: "",\n'
             '      apariencia: %s,\n      notas: %s } },') % (
            js(f['id']), js(f['sec']), f['pag'], js(f['nombre']), js('Archiater (chief physician) to King Philip Augustus of France'), num(d['Size']), ', '.join(str(n) for n in car),
            js(edad), js(conf), num(d['Soak']), js(d['Fatigue Levels']), js(atq), js(hab), js(resto), js(d['Personality Traits']), js(d['Reputations']),
            js(d['Appearance']), js(' '.join(f['prosa'])))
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
    print('fichas:', len(FICHAS), '· hechizos:', len(SPELLS), '· enfermedades:', len(DISEASES))
    if '-v' in sys.argv:
        print('\n--- guiones unidos al cortar línea:')
        for x in sorted(UNIDOS):
            print('  ', x)


if __name__ == '__main__':
    main()
