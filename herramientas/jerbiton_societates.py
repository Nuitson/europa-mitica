"""La Casa Jerbiton de «Casas de Hermes: Societates» (cap. II, pp. 55-100) para la página «La Casa Jerbiton» de Ayudas de juego
(js/app/saga/jerbiton.js): data/jerbiton.json.

  python -X utf8 herramientas/jerbiton_societates.py          (con --ver imprime el esquema de lo que sale)

Lee libros/es/hoh-s.pdf con pdftotext (orden de lectura), páginas 56 a 101 del PDF (la impresa es una menos). Se toma todo lo que no es
historia: «Vida exquisita» (ocio, intriga, familia, viajes, imagen, etiqueta y banquetes), «Estructura de la Casa» (primus, Valnastium, ligas),
«Diseñar magi Jerbiton», «Magia urbana», «La belleza de lo creado», «Percepción y engaño» y «Memoria». No están la «Historia» (pp. 56-62), que
es historia pura, ni las «Nuevas Virtudes y Defectos» (ya están en el compendio de Virtudes y Defectos de la web). Los hechizos de ejemplo salen
en su sitio del texto y también los usa herramientas/jerbiton_catalogo.py para el catálogo de hechizos.
El PDF mete los recuadros en medio del texto y deja párrafos a medias entre páginas: cada trozo del texto va aquí por su línea de principio, de
modo que el párrafo que un recuadro interrumpe se une y el recuadro va detrás. Las notas al pie se ponen detrás del párrafo que las llama. Los
párrafos que el PDF corta en líneas sueltas (columnas estrechas) se unen y las listas que aplana se vuelven a partir.
Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G

RAIZ = G.RAIZ
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-s.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'jerbiton.json')
FUENTE = '«Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)'
F = G.F

DOS = [('Ampliaciones: aproximar la ilusión', 'al órgano sensorial', 'Ampliaciones: aproximar la ilusión al órgano sensorial'),
       ('Sinestesia: intercambiar los órga-', 'nos sensoriales', 'Sinestesia: intercambiar los órganos sensoriales'),
       ('Miniaturas: engaños mediante', 'el uso de la perspectiva', 'Miniaturas: engaños mediante el uso de la perspectiva'),
       ('Hechizos dominados para persona-', 'jes urbanos', 'Hechizos dominados para personajes urbanos'),
       ('Sentidos secundarios', 'adicionales', 'Sentidos secundarios adicionales')]

def leer():
    """(líneas, páginas del PDF de cada una, notas al pie)"""
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '56', '-l', '101', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    rows = []
    for k, pg in enumerate(t.split('\x0c')):
        for l in pg.split('\n'):
            l = l.rstrip()
            l = re.sub(r' ?CAPÍTULO ?', ' ', l) if l.strip() != 'CAPÍTULO' else l
            if l.strip() and not re.fullmatch(r'\d{1,3}', l.strip()) and l.strip() != 'CAPÍTULO':
                rows.append((l.strip(), 56 + k))
    # los títulos que el PDF parte en dos líneas
    out, i = [], 0
    while i < len(rows):
        d = next((x for x in DOS if rows[i][0] == x[0] and i + 1 < len(rows) and rows[i + 1][0] == x[1]), None)
        if d:
            out.append((d[2], rows[i][1])); i += 2; continue
        out.append(rows[i]); i += 1
    rows = out
    ini = next(i for i, r in enumerate(rows) if r[0] == 'Vida exquisita')
    fin = next(i for i, r in enumerate(rows) if r[0].startswith('MuMe 25 A: Ocular, D: Lunar'))
    rows = rows[ini:fin + 1]
    notas, L, PG = {}, [], []
    for l, p in rows:
        m = re.match(r'^(\d) (?=[A-ZÁÉÍÓÚ«])', l)
        if m and 2 <= int(m.group(1)) <= 8 and len(l) > 25:
            notas[m.group(1)] = l[2:]
            continue
        m = re.match(r'^(\*{2,3}) (.+)', l)
        if m:
            notas[m.group(1)] = m.group(2)
            continue
        L.append(l); PG.append(p)
    return L, PG, notas

L, PG, NOTAS = leer()

def ix(txt, desde=0):
    """la primera línea que empieza por txt (o, con «=» delante, que es igual a txt), a partir de «desde»"""
    if txt.startswith('='):
        return next(i for i in range(desde, len(L)) if L[i] == txt[1:])
    return next(i for i in range(desde, len(L)) if L[i].startswith(txt))

def seg(a, b=None, desde=0):
    """las líneas desde la que empieza por «a» hasta la que empieza por «b» (sin incluirla)"""
    i = ix(a, desde)
    return L[i:(ix(b, i + 1) if b else len(L))]

def una(a):
    return [L[ix(a)]]

def pag(a):
    return PG[ix(a)] - 1

def t(a, b=None, desde=0):
    return ('t', seg(a, b, desde))

def u(a):
    return ('t', una(a))

def caja(titulo, *lineas):
    return ('c', titulo, [x for l in lineas for x in l])

def build(piezas, H=(), C=()):
    B, buf = [], []
    def vacia():
        nonlocal buf
        if buf:
            for p in G.parrafos(buf, H + C):
                if p in H: B.append({'h': p})
                elif p in C: B.append({'c': p})
                else: B.append({'p': p})
        buf = []
    for z in piezas:
        if z[0] == 't': buf += z[1]
        elif z[0] == 'c':
            vacia()
            B.append({'caja': z[1], 'p': [re.sub(r'\s+', ' ', x).strip() for x in G.parrafos(z[2], H + C)]})
        elif z[0] == 'b':
            vacia(); B.append(z[1])
    vacia()
    return B

def tx(b):
    return b['p'] if isinstance(b.get('p'), str) else ''

def parte(p, inicios):
    """un párrafo que el PDF aplana: se parte por donde empieza cada elemento (lo que haya antes del primero queda aparte)"""
    pos = [p.index(s) for s in inicios]
    assert pos == sorted(pos), inicios
    cortes = ([0] if pos[0] > 0 else []) + pos
    return [p[a:b].strip() for a, b in zip(cortes, cortes[1:] + [len(p)])]

def trocea(B, empieza, inicios, como='l'):
    """sustituye el párrafo que empieza por «empieza» por (lo que antes del primer elemento haya y) la lista de sus elementos"""
    i = next(k for k, b in enumerate(B) if isinstance(b.get('p'), str) and b['p'].startswith(empieza))
    p = B[i]['p']
    partes = parte(p, inicios)
    antes = [] if p.startswith(inicios[0]) else [partes.pop(0)]
    if como == 'l': nuevos = [{'p': x} for x in antes] + [{'l': partes}]
    else: nuevos = [{'p': x} for x in antes + partes]
    return B[:i] + nuevos + B[i + 1:]

def puntoycoma(B, empieza, extra=()):
    """un párrafo que es una lista de elementos separados por «;»"""
    i = next(k for k, b in enumerate(B) if isinstance(b.get('p'), str) and b['p'].startswith(empieza))
    it = re.split(r'(?<=;) ', B[i]['p'])
    return B[:i] + [{'l': it}] + B[i + 1:]

def junta(B):
    out = []
    for b in B:
        if out and isinstance(b.get('p'), str) and b['p'][:1].islower() and isinstance(out[-1].get('p'), str):
            out[-1]['p'] += ' ' + b['p']
        else:
            out.append(b)
    return out

def pon_notas(B, claves):
    """las notas al pie van detrás del párrafo que las llama (el número pegado a la palabra) y, si no, de la caja que la lleve"""
    for n in claves:
        t_ = NOTAS[n]
        pat = (r'[A-Za-zÁÉÍÓÚáéíóúñ)»]%s(?=[\s.,;:)]|$)' % re.escape(n)) if n[0].isdigit() else (r'\w%s(?!\*)' % re.escape(n))
        k = next((i for i, b in enumerate(B) if isinstance(b.get('p'), str) and re.search(pat, b['p'])), None)
        if k is None:
            k = next((i for i, b in enumerate(B) if b.get('caja') and (re.search(pat, b['caja']) or any(re.search(pat, x) for x in b['p']))), None)
        if k is None:
            k = next((i for i, b in enumerate(B) if b.get('tabla') and any(re.search(pat, c) for f in b['tabla']['filas'] for c in f)), None)
        assert k is not None, ('nota sin llamada', n)
        B.insert(k + 1, {'n': (n + '. ' if n[0].isdigit() else n + ' ') + t_})
    return B

# ----------------------------------------------------------------------------------------------------- hechizos de ejemplo
FORMAS = {'Co': 'Corpus', 'An': 'Animal', 'Aq': 'Aquam', 'Au': 'Auram', 'He': 'Herbam', 'Ig': 'Ignem', 'Im': 'Imaginem', 'Me': 'Mentem', 'Te': 'Terram', 'Vi': 'Vim'}
TECS = {'Cr': 'Creo', 'In': 'Intellego', 'Mu': 'Muto', 'Pe': 'Perdo', 'Re': 'Rego'}
# (nombre, línea por la que sigue el libro)
HECHIZOS = [('Dispersar la materia', 'Los magi pueden manipular con sus Artes'), ('Emboscar desde la nada', '=Esconderse entre la multitud'),
            ('Esconderse entre la multitud', '=Species itinerantes'), ('Revelar las pinceladas', '=Ejemplos de sinestesia'), ('Evidenciar los daños', '=El color del calor'),
            ('El color del calor', '=El rastro luminoso del ladrón'), ('El rastro luminoso del ladrón', 'El factor de dificultad de la tirada de Percepción'),
            ('La ventana falsa', '=El grito ahogado'), ('El grito ahogado', '=Trampantojo'), ('Trampantojo', '=Impronta abrumadora'), ('Impronta abrumadora', '=Estados de consciencia'),
            ('Crear el símil', '=Agnosia'), ('Agnosia', 'Algunos magi dicen haber encontrado niños'), ('Derribar la barrera de escudos', '=Ejemplos de hechizos sobre la memoria episódica'),
            ('Recuerdo infamatorio', '=Motu proprio'), ('Motu proprio', None)]

def hechizo(nombre):
    """el hechizo tal cual lo da el libro: dict con tec, forma, req, nivel, alc, dur, obj, desc (párrafos), base, pag"""
    fin = dict(HECHIZOS)[nombre]
    i = ix('=' + nombre)
    ls = L[i + 1:(ix(fin, i + 1) if fin else len(L))]
    P = G.parrafos(ls)
    m = re.match(r'^(Cr|In|Mu|Pe|Re)(Co|An|Aq|Au|He|Ig|Im|Me|Te|Vi)(?:\((Co|An|Aq|Au|He|Ig|Im|Me|Te|Vi)\))? (\d+) A: (.+?), D: (.+?), O: (\S+)\s*(.*)$', P[0])
    assert m, (nombre, P[0][:80])
    tec, forma, req, nivel, alc, dur, obj, resto = m.groups()
    P = ([resto] if resto else []) + P[1:]
    b = re.search(r'\s*(\(Base [^()]*\))\.?$', P[-1])
    assert b, (nombre, P[-1][-80:])
    base = b.group(1)
    P[-1] = P[-1][:b.start()].strip()
    if not P[-1]: P.pop()
    cab = '%s%s %s A: %s, D: %s, O: %s' % (tec, forma, nivel, alc, dur, obj)
    cab = '%s%s%s %s A: %s, D: %s, O: %s' % (tec, forma, '(' + req + ')' if req else '', nivel, alc, dur, obj)
    return {'n': nombre, 'tec': TECS[tec], 'forma': FORMAS[forma], 'req': FORMAS[req] if req else None, 'nivel': int(nivel), 'alc': alc, 'dur': dur, 'obj': obj,
            'desc': P, 'base': base, 'cab': cab, 'pag': pag('=' + nombre)}

def caja_hechizo(nombre):
    h = hechizo(nombre)
    return ('b', {'caja': nombre, 'p': [h['cab']] + h['desc'] + [h['base']]})

# ----------------------------------------------------------------------------------------------------- tablas
REGALOS = lambda: {'tabla': {'t': 'Información que da la tirada para elegir un regalo', 'cab': ['Factor de dificultad', 'Información por conseguir'], 'filas': [
    ['6', L[ix('El personaje sabe qué tipo de regalos')]], ['9', L[ix('Mejora la información anterior, por lo que')]], ['12', L[ix('Mejora todavía más la información anterior')]]], 'nota': None}}
MATERIAS = lambda: {'tabla': {'t': 'Materias primas', 'cab': ['Materia prima', 'Nivel'], 'filas': list(map(list, zip(
    re.split(r' (?=[A-Z])', L[ix('Materia prima Cristal')][len('Materia prima '):]), L[ix('Nivel 3 1 4')][len('Nivel '):].split(' ')))), 'nota': None}}
TRABAJO = ['Trivial', 'Sencillo', 'Fácil', 'Medio', 'Difícil', 'Muy difícil', 'Impresionante', 'Extraordinario', 'Casi imposible']
def DIFICULTADES():
    notas = parte(L[ix('Notas Casi nunca merece la pena')][len('Notas '):], ['Casi nunca', 'La gente sin formación', 'Los artistas medianamente', 'Los artistas cualificados',
                  'Los artistas muy cualificados', 'Los artistas excepcionalmente', 'Obras excepcionales', 'Las obras de arte más bellas', 'El culmen'])
    assert len(notas) == 9
    return {'tabla': {'t': 'Factores de dificultad para la creación y manufactura de objetos', 'cab': ['Trabajo artístico', 'Factor de dificultad', 'Notas'],
                      'filas': [[a, str(3 * (i + 1)), n] for i, (a, n) in enumerate(zip(TRABAJO, notas))], 'nota': None}}
TRANSPARENCIAS = {'tabla': {'t': 'Modificadores al factor de dificultad de las transparencias', 'cab': ['Modificador', 'Objetivo'], 'filas': [
    ['+3', 'Objetos de tamaño Sala o Grupo.'], ['+6', 'Estructuras.'], ['+9', 'Espacios delimitados por el objetivo Límite.']], 'nota': None}}
MINIATURAS = {'tabla': {'t': 'Modificadores al factor de dificultad de las miniaturas', 'cab': ['Modificador', 'Circunstancia'], 'filas': [
    ['+3', 'Miniaturas que simulan un objetivo Sala.'], ['+6', 'Miniaturas que simulan un objetivo Estructura.'], ['+9', 'Miniaturas que simulan un objetivo Límite.'],
    ['–1 a –3', 'El observador tiene poco espacio para moverse o tiene visuales limitadas.']], 'nota': None}}

# ----------------------------------------------------------------------------------------------------- las secciones
def vida():
    H = ('Buscando la belleza', 'Evitando la fealdad', 'Gusto', 'Arte', 'Lugares bellos', 'Ocio', 'En su justa medida', 'Intriga', 'Familia', 'Inmiscuirse en asuntos mundanos',
         'Nepotismo', 'Viajes', 'Imagen')
    C = ('Acogida', 'Itinerarium', 'Paradoxografía', 'Vestimenta', 'Animales')
    pz = [t('La Casa Jerbiton está unida', '=¿Por qué son feas las hadas?'),
          u('creatividad mientras sigan'),
          caja('¿Por qué son feas las hadas?', una('A pesar de su belleza')),
          t('Por otro lado, como la artesanía', '=¿Por qué muchos de los magi de otras Casas tienen tan mal gusto?'),
          u('Ya que los parajes vírgenes'),
          caja('¿Por qué muchos de los magi de otras Casas tienen tan mal gusto?', una('Muchos magi que no son de la Casa Jerbiton')),
          t('=Ocio', '=Familia'),
          t('=Familia', '=Reputación familiar'), u('son de noble cuna'),
          caja('Reputación familiar', una('Al igual que los individuos')),
          t('=Inmiscuirse en asuntos mundanos', '=Itinerarium'),
          t('=Itinerarium', '=Mapamundi'),
          caja('Mapamundi', una('La Roma del año 5 a. C.')),
          t('Así, el itinerarium moderno', '=Paradoxografía'),
          t('=Paradoxografía', '=Ideas para relatos: paradoxografía'), u('de humor. Con la creación'),
          caja('Ideas para relatos: paradoxografía', una('Hace no mucho se encontró el cuerpo')),
          u('Leer o escribir una paradoxografía'),
          t('=Imagen', '=Etiqueta')]
    B = build(pz, H, C)
    B = trocea(B, 'Defenderse a uno mismo', ['Defenderse a uno mismo', 'Mantener correspondencia', 'Ser identificado como un magus', 'Realizar actividades comerciales',
                                             'Ofrecer bienes o servicios', 'Raptar a niños con el Don'])
    B = trocea(B, 'Los personajes derrotan a una poderosa hada', ['Los personajes derrotan a una poderosa hada', 'La alianza tiene que derrotar', 'Los personajes conocen a un juglar'])
    return pon_notas(B, ['2'])

def etiqueta():
    H = ('Etiqueta', 'Los grandes banquetes', 'Cortesía hermética y hospitalidad')
    C = ('Individual', 'Competitiva', 'Cooperativa')
    pz = [t('Las reglas de la etiqueta no son arbitrarias', '=Dinero y buenos modales'),
          caja('Dinero y buenos modales', seg('Un personaje mundano puede sumar', '=Factor de')),
          ('b', REGALOS()),
          t('=Los grandes banquetes', '=Estructura de la Casa')]
    B = build(pz, H, C)
    B = puntoycoma(B, 'anunciar su llegada')
    B = puntoycoma(B, 'ser claro en su ofrecimiento')
    B = pon_notas(B, ['3'])
    k = next(i for i, b in enumerate(B) if b.get('tabla'))
    B.insert(k + 1, {'n': '4. ' + NOTAS['4']})
    return B

def estructura():
    H = ('El Primus', 'La elección del Primus', 'El Primus actual y su familia', 'La política del Primus', 'Valnastium', 'Afiliación a las ligas', 'Diseñar una liga', 'Ejemplos de ligas')
    pz = [u('Aquello que diferencia la Casa Jerbiton'),
          t('=El Primus', '=Rético'),
          u('sobre la intervención hermética'), u('Aunque la política del primus hacia la Iglesia'),
          caja('Rético', una('Los residentes mundanos de Valnastium')),
          t('=Valnastium', '=Afiliación a las ligas'),
          t('=Afiliación a las ligas', 'progrese.'),
          # el PDF pone «Ejemplos de ligas» y la primera liga entre medias de las ventajas de la liga y su ejemplo
          t('SEDE: muchas ligas', 'LOS GASTRÓNOMOS'),
          u('progrese.'),
          t('=Ejemplos de ligas', 'SEDE: muchas ligas'),
          t('LOS GASTRÓNOMOS', '=Diseñar magi Jerbiton')]
    B = build(pz, H, ())
    return pon_notas(B, ['5', '6'])

def magi():
    H = ('¿Son los magi Jerbiton menos inteligentes?', 'Virtud gratuita', 'Virtudes y Defectos preferidos')
    don = L[ix('El Don Silencioso es la Virtud')]
    amor = L[ix('Los magi Jerbiton suelen tener la Virtud Amor Verdadero')]
    pz = [t('Los miembros de la Casa Jerbiton pueden vivir como quieran', 'El Don Silencioso es la Virtud'),
          ('b', {'caja': '', 'p': parte(don, ['El Don Silencioso es la Virtud', 'Los artistas entre los magi Jerbiton', 'Los personajes interesados en la filosofía',
                                              'Los magi de la Casa Jerbiton a veces', 'El deseo de lanzar hechizos', 'Las Habilidades sobrenaturales como'])}),
          ('b', {'caja': '', 'p': parte(amor, ['Los magi Jerbiton suelen tener la Virtud Amor Verdadero', 'Los magi Jerbiton toleran mucho mejor', 'Por último, muchos magi Jerbiton son Trotamundos'])})]
    return build(pz, H, ())

def urbana():
    H = ('Lacunae', 'Efectos pequeños y bonos de penetración elevados', 'Magia ceremonial', 'Hechizos dominados para personajes urbanos', 'Invocar al santo patrón',
         'Conexiones arcanas', 'Manufacturar objetos con magia de Rego')
    C = ('Encontrar nuevas lacunae', 'Hechizos discretos', 'Hechizos públicos', 'Hechizos flagrantes')
    pz = [t('Los miembros de la Casa Jerbiton son unos pioneros', '=Encontrar nuevas lacunae'), u('espíritu de dicho lugar'),
          t('=Encontrar nuevas lacunae', 'espíritu de dicho lugar'), u('En la segunda sección de El reino del poder mágico'),
          t('=Efectos pequeños y bonos de penetración elevados', '=Invocar al santo patrón'),
          u('ceremonial con la magia formulaica'),
          t('=Invocar al santo patrón', 'ceremonial con la magia formulaica'),
          t('=Conexiones arcanas', 'Materia prima'),
          ('b', MATERIAS())]
    B = build(pz, H, C)
    B = trocea(B, 'Las lacunae ocupan los lugares', ['Las lacunae ocupan los lugares', 'Las lacunae aparecen en parajes', 'Las lacunae aparecen cuando en un mismo', 'El origen de muchas lacunae es inexplicable'])
    B = trocea(B, 'Se pueden adquirir durante la creación de la alianza', ['Se pueden adquirir durante', 'Se pueden conseguir durante', 'Pueden aparecer en los relatos',
                                                                          'Los personajes pueden buscar lacunae', 'Los jugadores cuyos personajes estén familiarizados', 'Los personajes con un vasto Conocimiento'])
    B = trocea(B, 'Una versión con alcance Personal', ['Una versión con alcance Personal', 'Una versión con alcance Toque u Ocular', 'Ojos curiosos', 'Evocar recuerdos alterados'])
    B = trocea(B, '+1 para las gemas', ['+1 para las gemas', '+2 para accesorios pequeños', '+3 para accesorios de tamaño mediano', '+4 para accesorios grandes'])
    i = next(k for k, b in enumerate(B) if tx(b).startswith('+5 para accesorios tan grandes'))
    B[i - 1]['l'].append(B[i]['p']); del B[i]
    return pon_notas(B, ['7'])

def belleza():
    H = ('Objetos bellos e ilusiones detalladas', 'Magia de Creo', 'Magia de Rego', 'Florituras')
    pz = [t('La magia ayuda proporcionando detalles a lo creado', '=Factores de dificultad para la creación y manufactura de objetos'),
          ('b', {'p': L[ix('Los factores de dificultad de la siguiente tabla')]}), ('b', DIFICULTADES()),
          t('Las improntas de los magi artistas', '=Percepción y engaño')]
    B = build(pz, H, ())
    B = trocea(B, 'Hacer lo que un artista mundano haría en un día', ['Hacer lo que un artista mundano haría en un día', 'Hacer lo que un artista mundano haría en un mes',
                                                                    'Hacer lo que un artista mundano haría en una estación', 'Hacer lo que un artista mundano haría en un año'])
    return puntoycoma(B, 'el color de las naranjas')

def percepcion():
    H = ('Species', 'Los grados de éxito de las ilusiones', 'Familiaridad: bonificaciones y penalizaciones a la Precisión', 'El proceso de la percepción', 'Mímesis: crear objetos ilusorios',
         'Sentidos secundarios adicionales', 'Species itinerantes', 'Transparencias', 'Activar los órganos sensoriales', 'Ampliaciones: aproximar la ilusión al órgano sensorial',
         'Sinestesia: intercambiar los órganos sensoriales', 'Manipular lo que interpreta la mente', 'Amorfos', 'Crear tendencias emocionales', 'Menguar la capacidad cognitiva',
         'Un listado de emociones', 'Miniaturas: engaños mediante el uso de la perspectiva', 'Estados de consciencia', 'Alterar los pensamientos')
    C = ('Hechizo de ejemplo sobre las species', 'Ejemplos de transparencias', 'Ejemplo de ampliación', 'Ejemplos de sinestesia', 'Ejemplo de ilusión amorfa', 'Ejemplos de miniaturas')
    amorfo = ('b', {'f': ' '.join(seg('Factor de dificultad de la víctima:', 'Si el total supera el factor de dificultad por seis'))})
    pz = [t('El Fundador era un experto', '=Hechizo de ejemplo sobre las species'),
          u('=Hechizo de ejemplo sobre las species'), caja_hechizo('Dispersar la materia'),
          t('Los magi pueden manipular con sus Artes', '=La mímesis** y el arte medieval'),
          ('c', 'La mímesis** y el arte medieval', seg('Los artistas medievales no buscan la mímesis', '=Ejemplos de transparencias')),
          u('=Ejemplos de transparencias'), u('La Parma Magica no puede resistir transparencias'),
          caja_hechizo('Emboscar desde la nada'), caja_hechizo('Esconderse entre la multitud'),
          t('=Species itinerantes', '=Modificador +3 +6'), ('b', TRANSPARENCIAS),
          t('=Activar los órganos sensoriales', '=Sinestesia: intercambiar los órganos sensoriales'),
          u('=Ejemplo de ampliación'), caja_hechizo('Revelar las pinceladas'),
          t('=Sinestesia: intercambiar los órganos sensoriales', '=Manipular lo que interpreta la mente'),
          u('=Ejemplos de sinestesia'), u('Los hechizos que transforman las species que activan un sentido'),
          caja_hechizo('Evidenciar los daños'), caja_hechizo('El color del calor'), caja_hechizo('El rastro luminoso del ladrón'),
          t('=Manipular lo que interpreta la mente', '=Ejemplo de ampliación'),
          u('El factor de dificultad de la tirada de Percepción'), amorfo,
          t('Si el total supera el factor de dificultad por seis', '=Crear tendencias emocionales'),
          t('=Crear tendencias emocionales', '=Miniaturas: engaños mediante el uso de la perspectiva'),
          t('=Miniaturas: engaños mediante el uso de la perspectiva', '=Modificador +3 +6 +9'), ('b', MINIATURAS),
          u('=Ejemplos de miniaturas'), u('Muchos de los siguientes hechizos tienen objetivo Parte'),
          caja_hechizo('La ventana falsa'), caja_hechizo('El grito ahogado'), caja_hechizo('Trampantojo'), caja_hechizo('Impronta abrumadora'),
          t('=Estados de consciencia', '=Memoria')]
    B = build(pz, H, C)
    B = trocea(B, 'Las species icónicas', ['Las species icónicas', 'Las species ecoicas', 'Las species hápticas', 'Las species olfativas y gustativas'])
    # los grados de éxito (3, 6, 9… 21)
    i = next(k for k, b in enumerate(B) if tx(b).startswith('Los magi pueden crear ilusiones de dos formas'))
    it = re.split(r' (?=\d{1,2}: el personaje)', B[i]['p'])
    B[i:i + 1] = [{'p': it[0]}] + [{'p': x} for x in it[1:]]
    # la familiaridad
    i = next(k for k, b in enumerate(B) if tx(b).startswith('El patrón subyacente'))
    a = parte(B[i]['p'], ['FALLO AUTOMÁTICO:', '–3. Esta penalización'])
    b2 = B[i + 1]['p']; b3 = B[i + 2]['p']
    assert b2.startswith('puede recordar con claridad') and b3.startswith('ven todas las semanas'), (b2[:30], b3[:30])
    lis = lambda x: {'l': re.split(r'(?<=[;.]) (?=[a-záéíóú])', x)}
    c2 = parte(b2, ['puede recordar', '+0. El conocimiento general'])
    c3 = parte(b3, ['ven todas las semanas', '+3. Los magi tienen', 'tienen y utilizan como modelos'])
    B[i:i + 3] = [{'p': x} for x in a] + [lis(c2[0]), {'p': c2[1]}, lis(c3[0]), {'p': c3[1]}, lis(c3[2])]
    B = trocea(B, 'INDIVIDUO: las species suficientes', ['INDIVIDUO:', 'PARTE:', 'GRUPO:'], 'p')
    B = puntoycoma(B, 'un objeto existe y emite species')
    B = trocea(B, 'El cuerpo tiene sentidos internos', ['El cuerpo tiene sentidos internos', 'La propiocepción es', 'El equilibrio es', 'El dolor no es'], 'p')
    B = trocea(B, 'Si el total supera el factor de dificultad por seis', ['Si el total supera el factor de dificultad por seis', 'Si el total supera el factor de dificultad por tres',
               'Si el total supera el factor de dificultad por menos de tres', 'Si el factor de dificultad supera el total de la víctima, la visión',
               'Si el factor de dificultad supera el total de la víctima por tres', 'Si el factor de dificultad supera el total de la víctima por seis',
               'Si el factor de dificultad supera el total de la víctima por nueve'])
    B = trocea(B, 'Los hechizos de Creo Mentem que crean emociones', ['Los hechizos de Creo Mentem que crean emociones', 'Los hechizos que generan una tendencia hacia una emoción',
               'Los hechizos que generan una emoción dirigida'], 'p')
    B = puntoycoma(B, 'ignorar detalles irrelevantes')
    i = next(k for k, b in enumerate(B) if tx(b).startswith('ANIMAL: cuando'))
    assert B[i + 1]['p'].startswith('INTROSPECTIVO:')
    B[i:i + 2] = [{'l': parte(B[i]['p'] + ' ' + B[i + 1]['p'], ['ANIMAL:', 'EXTÁTICO:', 'INCONSCIENTE:', 'INTROSPECTIVO:', 'ONÍRICO:', 'REFLEXIVO:', 'SONÁMBULO:'])}]
    return pon_notas(B, ['**', '***'])

def memoria():
    H = ('Memoria semántica', 'Memoria procedimental', 'Memoria episódica', 'Memorizar el conocimiento creado', 'Otros trucos memorísticos')
    C = ('Ejemplos de hechizos sobre la memoria semántica', 'Ejemplo de hechizo sobre la memoria procedimental', 'Ejemplos de hechizos sobre la memoria episódica')
    pz = [t('Aunque hay muchas clases de memoria', '=Ejemplos de hechizos sobre la memoria semántica'),
          u('=Ejemplos de hechizos sobre la memoria semántica'), caja_hechizo('Crear el símil'), caja_hechizo('Agnosia'),
          t('Algunos magi dicen haber encontrado niños', '=Ejemplo de hechizo sobre la memoria procedimental'),
          u('=Ejemplo de hechizo sobre la memoria procedimental'), caja_hechizo('Derribar la barrera de escudos'),
          u('=Ejemplos de hechizos sobre la memoria episódica'), u('Los hechizos del libro de reglas básico suelen basarse'),
          caja_hechizo('Recuerdo infamatorio'), caja_hechizo('Motu proprio')]
    B = build(pz, H, C)
    B = trocea(B, 'la memoria semántica, que se graba', ['la memoria semántica', 'la memoria procedimental', 'la memoria episódica'])
    B = trocea(B, 'PIFIA: el personaje ha creado', ['PIFIA:', 'FALLO:', 'ÉXITO: ', 'ÉXITO (SUPERA POR TRES', 'ÉXITO (SUPERA POR SEIS', 'ÉXITO (SUPERA POR NUEVE'])
    return pon_notas(B, ['8'])

# (id, nombre, línea del título, línea desde la que no es de la sección, función)
SECCIONES = [('vida', 'Vida exquisita', '=Vida exquisita', '=Etiqueta', vida), ('etiqueta', 'Etiqueta y banquetes', '=Etiqueta', '=Estructura de la Casa', etiqueta),
             ('estructura', 'Estructura de la Casa', '=Estructura de la Casa', '=Diseñar magi Jerbiton', estructura),
             ('magi', 'Diseñar magi Jerbiton', '=Diseñar magi Jerbiton', '=Nuevas Virtudes y Defectos', magi), ('urbana', 'Magia urbana', '=Magia urbana', '=La belleza de lo creado', urbana),
             ('belleza', 'La belleza de lo creado', '=La belleza de lo creado', '=Percepción y engaño', belleza),
             ('percepcion', 'Percepción y engaño', '=Percepción y engaño', '=Memoria', percepcion), ('memoria', 'Memoria', '=Memoria', None, memoria)]

def main():
    S = []
    for id_, n, a, b, f in SECCIONES:
        pa = pag(a)
        pb = PG[ix(b) - 1] - 1 if b else PG[-1] - 1
        B = junta(f())
        S.append({'id': id_, 'n': n, 'pags': '%d-%d' % (pa, pb) if pb > pa else str(pa), 'bloques': B})
    return S

def vuelca(B):
    for b in B:
        k = list(b.keys())[0]; v = b[k]
        if k == 'caja': v = b['caja'] + ' [' + str(len(b['p'])) + '] ' + ' || '.join(x[:50] for x in b['p'])
        elif k == 'l': v = '[%d] ' % len(v) + ' || '.join(x[:45] for x in v)
        elif k == 'tabla': v = b['tabla']['t'] + ' ' + str(len(b['tabla']['filas'])) + ' filas'
        print(k, '|', str(v)[:200], ('...' + str(v)[-50:]) if isinstance(v, str) and len(v) > 250 else '')

if __name__ == '__main__':
    S = main()
    if '--ver' in sys.argv:
        for s_ in S:
            print('=====', s_['id'], s_['pags'])
            vuelca(s_['bloques'])
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump({'fuente': FUENTE, 'sec': S}, f, ensure_ascii=False, separators=(',', ':')); f.write('\n')
    print('escrito', SALIDA, os.path.getsize(SALIDA), [(x['id'], len(x['bloques']), x['pags']) for x in S])
