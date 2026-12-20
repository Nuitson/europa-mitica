"""«Art & Academe», grupo D «Educación institucional» (cap. VI «Institutional Education», pp. 79-89) para la página «Arte y Academia»
(js/app/saga/art-academe.js): data/aa-d.json, y la ficha del hermano Julián (p. 85) para el Bestiario (js/app/saga/bestiarioaad.js).

  python -X utf8 herramientas/aa_d.py

Lee libros/en/aa.pdf con pdftotext -raw (orden del contenido: los recuadros salen con su título, a menudo al final del texto de la página; la
página del PDF es la impresa: la 79 del PDF es la 79 del libro). Las páginas 80 y 83 son solo ilustración (sin texto). Cada pestaña dice qué
líneas de qué página toma (los recuadros se sacan y se ponen donde toca); los párrafos que el PDF corta en líneas se unen, se quitan
cabeceras y pies y se arreglan las ligaduras rotas. Las tablas se montan mirando el texto de la página (-table). Las erratas del libro se copian
tal cual. Texto de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'aa.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'aa-d.json')
SALIDA_JS = os.path.join(RAIZ, 'js', 'app', 'saga', 'bestiarioaad.js')
FUENTE = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '”', '…')
# palabras compuestas que el PDF corta en fin de línea y que conservan su guion
GUION = {'eleventh-century', 'rough-necked', 'one-on-one', 'black-robed'}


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
        x = Ln(re.sub(r'(fi|fl) (?=[a-z])', r'\1', l.strip()))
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
    L = [x for x in L[1:] if x != 'Art & Academe']
    while L and not L[-1].strip():
        L.pop()
    return L


P = {p: pdftxt(p) for p in (79, 81, 82, 84, 85, 86, 87, 88, 89)}


def idx(p, s, desde=0):
    for i in range(desde, len(P[p])):
        if (P[p][i] == s[1:]) if s.startswith('=') else P[p][i].startswith(s):     # «=texto»: la línea entera
            return i
    raise AssertionError((p, s))


def ex(p, a=None, b=None):
    """líneas de la página p desde la que empieza con a (o el principio) hasta la que empieza con b (sin incluirla; o el final)"""
    i = 0 if a is None else idx(p, a)
    j = len(P[p]) if b is None else idx(p, b, i + 1)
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


def formula(L):
    """una fórmula (el PDF la parte en renglones): un solo bloque {f}"""
    t = ''
    for x in L:
        t = x if not t else junta_renglones(t, x)
    return {'f': re.sub(r'\s+', ' ', t).strip()}


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota:
        d['nota'] = nota
    return {'tabla': d}


SEC = []


def seccion(id, n, pags, B):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': une_cortes(B)})


# ---------------------------------------------------------------------------------------------------- 1. Los límites de la educación (p. 79)
TABLA_LIMITES = tabla('Institution limits (p. 79)', ['Institution', 'Limit', 'Major Subjects', 'Minor Subjects'], [
    ['Rural Parish School', '2', 'Artes Liberales, Latin', ''],
    ['Urban Parish School', '3', 'Artes Liberales, Latin', 'Theology'],
    ['Cathedral School', '6', 'Artes Liberales, Latin, Theology', 'Canon Law, Philosophiae'],
    ['Monastic School', '4', 'Artes Liberales, Latin, Theology', 'Medicine, Philosophiae'],
    ['Municipal School (Italy)', '5', 'Artes Liberales, Latin, Medicine or Civil Law', 'Philosophiae, Theology'],
    ['Imperial School (Spain)', '5', 'Artes Liberales, Latin, Greek, Hebrew', 'Medicine, Philosophiae'],
    ['Private Tutor', '6', 'Artes Liberales, Latin (usually)', 'Any Academic Ability'],
    ['Royal Court', '4', 'Artes Liberales, Latin', 'Philosophiae, Theology']])
seccion('d-limites', 'Los límites de la educación', '79', (
    parr(ex(79, 'The thirteen century', 'Parish Schools')) +
    [{'h': 'The Limits of Education'}] + parr(ex(79, 'Most learned men', 'Institution')) + [TABLA_LIMITES]))

# ---------------------------------------------------------------------------------------------------- 2. Escuelas parroquiales (pp. 79, 81)
seccion('d-parroquiales', 'Escuelas parroquiales', '79, 81', (
    [{'h': 'Parish Schools'}] + parr(ex(79, 'Parish Schools', 'Chapter Six')[1:]) +
    parr(ex(81, None, 'Attending a Parish School:')) +
    [formula(ex(81, 'Attending a Parish School:', 'If the parent or guardian'))] +
    parr(ex(81, 'If the parent or guardian', '=Cathedral'))))

# ---------------------------------------------------------------------------------------------------- 3. Escuelas catedralicias (pp. 81, 82, 84)
seccion('d-catedralicias', 'Escuelas catedralicias', '81-82, 84', (
    [{'h': 'Cathedral Schools'}] + parr(ex(81, '=Cathedral', 'Female Scholars')[2:]) +
    parr(ex(82, 'Cathedrals are monumental', 'Attending a Cathedral School:')) +
    [formula(ex(82, 'Attending a Cathedral School:', 'Just as for parish schools'))] +
    parr(ex(82, 'Just as for parish schools', 'Holy Orders')) +
    parr(ex(84, 'play such an event', '=Monastic')) +
    [caja('Story Seed: The Unbearable Professor', ex(84, 'Story Seed: The Unbearable', 'St Dominic and St Francis')[1:])]))

# ---------------------------------------------------------------------------------------------------- 4. Mujeres eruditas (p. 81)
seccion('d-mujeres', 'Mujeres eruditas', '81', [{'h': 'Female Scholars'}] + parr(ex(81, 'Female Scholars')[1:]))

# ---------------------------------------------------------------------------------------------------- 5. Órdenes sagradas (p. 82)
seccion('d-ordenes', 'Órdenes sagradas', '82', [{'h': 'Holy Orders'}] + parr(ex(82, 'Holy Orders')[1:]))

# ---------------------------------------------------------------------------------------------------- 6. Escuelas monásticas (pp. 84-86)
seccion('d-monasticas', 'Escuelas monásticas', '84-86', (
    [{'h': 'Monastic Schools'}] + parr(ex(84, '=Monastic', 'Story Seed: The Unbearable')[2:]) +
    parr(ex(85, 'cal and secular neighbors', '=Brother Julian')) +
    parr(ex(86, 'benefit from an education.', 'The Rules of Silence')) +
    [caja('Story Seed: An Unlikely Connection', ex(86, 'Story Seed: An Unlikely', 'Story Seed: A Plague')[1:])]))

# ---------------------------------------------------------------------------------------------------- 7. Las reglas del silencio y de la lectura (p. 86)
seccion('d-silencio', 'Reglas del silencio y de la lectura', '86', (
    [{'h': 'The Rules of Silence and Reading'}] + parr(ex(86, 'Monks live under a strict code', 'Urban Schools'))))

# ---------------------------------------------------------------------------------------------------- 8. San Domingo y San Francisco (p. 84)
seccion('d-domingo', 'Santo Domingo y San Francisco', '84', [{'h': 'St Dominic and St Francis'}] + parr(ex(84, 'St Dominic and St Francis')[1:]))

# ---------------------------------------------------------------------------------------------------- 9. El hermano Julián (p. 85)
JULIAN = ex(85, '=Brother Julian')[1:]
iA = next(i for i, x in enumerate(JULIAN) if x.startswith('Born deformed'))
CAMPOS_J = ('Characteristics:', 'Size:', 'Age:', 'Decrepitude:', 'Warping Score:', 'Confidence Score:', 'Virtues and Flaws:', 'Personality Traits:',
            'Combat:', 'Dodge:', 'Fist:', 'Soak:', 'Fatigue Levels:', 'Wound Penalties:', 'Abilities:', 'Equipment:', 'Encumbrance:', 'Appearance:')
FJ = []
for x in JULIAN[:iA]:
    if x.startswith(CAMPOS_J):
        FJ.append(str(x))
    else:
        FJ[-1] = junta_renglones(FJ[-1], str(x))
FJ = [re.sub(r'\s+', ' ', x).strip() for x in FJ]
# el campo «Appearance» acaba en «young age.»; lo demás es prosa
apar = FJ[-1]
FJ_CAMPOS = FJ[:-1]
cierre = apar.index('young age.') + len('young age.')
assert cierre == len(apar), apar
PROSA_J = parrafos(JULIAN[iA:])
# la ficha y su texto están en el Bestiario (bestiarioaad.js, el texto en «notas»): en el libro queda solo la nota
seccion('d-julian', 'El hermano Julián', '85', [{'h': 'Brother Julian'}, {'n': '[Ficha en el Bestiario (reino mundano): Brother Julian, p. 85]'}])

# ---------------------------------------------------------------------------------------------------- 10. Escuelas urbanas (pp. 86-87)
seccion('d-urbanas', 'Escuelas urbanas', '86-87', (
    [{'h': 'Urban Schools'}] + parr(ex(86, 'Urban Schools', 'Story Seed: An Unlikely')[1:]) +
    parr(ex(87, None, 'Private')) +
    [caja('Story Seed: A Plague of Dogs', ex(86, 'Story Seed: A Plague')[1:])]))

# ---------------------------------------------------------------------------------------------------- 11. Instructores privados (p. 87)
seccion('d-privados', 'Instructores privados', '87', [{'h': 'Private Instructors'}] + parr(ex(87, 'Private', 'Muslim')[2:]))

# ---------------------------------------------------------------------------------------------------- 12. Traducciones (p. 87)
seccion('d-traducciones', 'Traducciones', '87', [{'h': 'Translations'}] + parr(ex(87, 'Translations')[1:]))

# ---------------------------------------------------------------------------------------------------- 13. Escuelas musulmanas (pp. 87-88)
seccion('d-musulmanas', 'Escuelas musulmanas', '87-88', (
    [{'h': 'Muslim Schools'}] + parr(ex(87, 'Muslim', 'Translations')[2:]) + parr(ex(88, None, 'Jewish Schools'))))

# ---------------------------------------------------------------------------------------------------- 14. Escuelas judías (pp. 88-89)
seccion('d-judias', 'Escuelas judías', '88-89', (
    [{'h': 'Jewish Schools'}] + parr(ex(88, 'Jewish Schools', 'Warring Faiths')[1:]) + parr(ex(89, None, 'Acquiring'))))

# ---------------------------------------------------------------------------------------------------- 15. Fe contra fe (p. 88)
seccion('d-fe', 'Fe contra fe: libros y disputas', '88', [{'h': 'Warring Faiths'}] + parr(ex(88, 'Warring Faiths')[1:]))

# ---------------------------------------------------------------------------------------------------- 16. Conseguir un puesto de enseñanza (p. 89)
iT = idx(89, 'Ease')
seccion('d-puesto', 'Conseguir un puesto de enseñanza', '89', (
    [{'h': 'Acquiring a Teaching Position'}] + parr(ex(89, 'Acquiring', 'Gaining a Clerkly Position:')[3:]) +
    [formula(ex(89, 'Gaining a Clerkly Position:', 'Ease'))] +
    [tabla('Gaining a Clerkly Position (p. 89)', ['Ease Factor', 'Position'], [
        ['12', 'Secular jurist, copyist'], ['15', 'Municipal, monastic, or royal court teacher'],
        ['18', 'Magister in artibus, doctor in (faculty), or cathedral school teacher']])] +
    parr(P[89][idx(89, 'The magister in artibus and doctor'):])))


# ---------------------------------------------------------------------------------------------------- la ficha del hermano Julián
def num(s):
    return int(s.replace('–', '-').replace('−', '-').replace('+', ''))


def js(x):
    return json.dumps(x, ensure_ascii=False)


def campo(pre):
    return next(x for x in FJ_CAMPOS if x.startswith(pre))[len(pre):].strip()


def ficha_js():
    car = [num(m) for m in re.findall(r'[A-Z][a-z]{2} ([+–\-−]?\d+)', campo('Characteristics:'))]
    assert len(car) == 8, car
    hab = []
    for n, v, e in re.findall(r'([A-Za-z][A-Za-z ]*?) (\d+) \(([^)]*)\)', campo('Abilities:')):
        hab.append({'n': n.strip(), 'v': int(v), 'esp': e})
    assert len(hab) == 16, len(hab)
    atq = [{'n': 'Dodge', 'ini': -1, 'ata': 'n/a', 'def': -1, 'dan': 'n/a'}, {'n': 'Fist', 'ini': -1, 'ata': 2, 'def': 2, 'dan': -4}]
    cual = ' · '.join(['Virtues and Flaws: ' + campo('Virtues and Flaws:'), 'Decrepitude: ' + campo('Decrepitude:'), 'Warping Score: ' + campo('Warping Score:'),
                       'Wound Penalties: ' + campo('Wound Penalties:')])
    L = ['/* Ficha del hermano Julián de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), para añadirla a la saga desde el',
         '   Bestiario (bestiarioasist.js). Una entrada es como las de bestiarioprovenza.js, { id, sec, pag, reino, nombre, concepto, tam, car, c }, con sec la',
         '   sección del libro y pag su página impresa. El texto de la ficha es el del libro, literal y en inglés (nombres, Virtudes y Defectos, Habilidades y',
         '   especialidades); solo las etiquetas del Bestiario (Aguante, Ataq., Def., etc.) salen en español. Lo genera herramientas/aa_d.py a partir de',
         '   libros/en/aa.pdf. */', '',
         "const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });",
         '', "export const AAD_LIBRO = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), ficha literal en inglés';",
         'export const AAD_SECS = [', '  ["educacion", "Educación institucional", "Capítulo VI, p. 85: el hermano Julián, fraile dominico, compañero de partida."],', '];', '',
         'export const AAD = [',
         '  { id: "aa-hermano-julian", sec: "educacion", pag: 85, reino: \'\', nombre: "Brother Julian", concepto: "Mendicant Friar (Dominican), companion", tam: %d, car: C(%s),' % (
             num(campo('Size:')), ', '.join(str(n) for n in car)),
         '    c: { reino: \'\', poder: 0, forma: "", animal: false, edad: %s, confianza: %s, aguante: %d, fatiga: %s, carga: %s,' % (
             js(campo('Age:')), js(campo('Confidence Score:')), num(campo('Soak:')), js(campo('Fatigue Levels:')), js(campo('Encumbrance:'))),
         '      ataques: %s,' % json.dumps(atq, ensure_ascii=False), '      habilidades: %s,' % json.dumps(hab, ensure_ascii=False),
         '      poderes: [],', '      cualidades: %s, rasgos: %s, reputaciones: "", equipo: %s, vis: "",' % (js(cual), js(campo('Personality Traits:')), js(campo('Equipment:'))),
         '      apariencia: %s,' % js(apar[len('Appearance:'):].strip()), '      notas: %s } },' % js(' '.join(PROSA_J)), '];']
    return '\n'.join(L) + '\n'


def main():
    with open(SALIDA, 'w', encoding='utf8') as f:
        json.dump({'fuente': FUENTE, 'sec': SEC}, f, ensure_ascii=False, indent=1)
        f.write('\n')
    with open(SALIDA_JS, 'w', encoding='utf8') as f:
        f.write(ficha_js())
    for s in SEC:
        print(s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    if '-v' in sys.argv:
        print('\n--- guiones unidos al cortar línea:')
        for x in sorted(UNIDOS):
            print('  ', x)


if __name__ == '__main__':
    main()
