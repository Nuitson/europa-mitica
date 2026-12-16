"""«El Reino del Poder Mágico» (Reinos de Poder: La Magia), capítulo I «Lugares Mágicos» (pp. 5-35: Introducción, Auras Mágicas y El Reino Mágico)
para la página «El Reino del Poder Mágico» de Ayudas de juego (js/app/saga/reino-magico.js): data/rm-a.json.

  python -X utf8 herramientas/rm_a.py

Lee libros/es/rop-m.pdf con pdftotext -raw (orden del contenido: los recuadros salen en medio del texto y sus títulos, al final de la página),
páginas 6 a 36 del PDF (la impresa es una menos). Cada pestaña dice qué líneas de qué página toma (los recuadros se sacan y se ponen donde
toca); los párrafos que el PDF corta en líneas se unen, se quita el relleno en latín de las láminas y se rehacen las letras capitulares.
Las tablas se montan a mano. Las erratas del libro se copian tal cual. Texto de «Reinos de Poder: La Magia» (Holocubierta Ediciones;
© Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'rop-m.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'rm-a.json')
FUENTE = '«Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '»', '”', '…')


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
        # sangría de primera línea de párrafo: empieza de 2 a 4 espacios más a la derecha que la línea anterior de su columna (o que el margen de la columna)
        c, ref = cols[i], None
        if c is not None:
            for j in range(i - 1, -1, -1):
                if cols[j] is not None and abs(cols[j] - c) <= 8:
                    ref = cols[j]
                    break
            if ref is None:
                ref = min(y for y in cols if y is not None and abs(y - c) <= 8)
        x.ind = c is not None and 2 <= c - ref <= 4
        out.append(x)
    return out


P = {p: pagina(p) for p in range(6, 37)}
# letras capitulares que el PDF pierde
for p, i, a, b in [(6, 18, 'l libro', 'El libro'), (9, 19, 'n lugar', 'Un lugar'), (22, 19, 'l Reino', 'El Reino')]:
    assert P[p][i].startswith(a), (p, i, P[p][i])
    P[p][i] = con(P[p][i], b + P[p][i][len(a):])


def R(p, a, b=None):
    L = P[p][a:b]
    while L and not L[-1].strip():
        L = L[:-1]
    return L


def junta(L, k=2):
    """une k líneas de un título en dos líneas"""
    return ' '.join(x.strip() for x in L[:k])


BRK = ('Se ha observado que algunas fuentes', 'Por otro lado, el Vacío Crepuscular es muy grande')
NUEVO = re.compile(r'^([A-ZÁÉÍÓÚ][\wáéíóúñü¿? ]{2,24}: |Nivel \d+: |General: |Total: |† N\. del T\.|I N\. del T\.|II N\. del T\.|Puntuación Base del Aura Igual a \d: )')


def parr(L, heads=(), subs=(), W=None):
    """líneas -> bloques {h}/{c}/{p}/{n}: une las líneas de cada párrafo (guion de fin de línea, línea corta que acaba en punto, línea en
    blanco o línea que empieza con «Nombre: »), y saca los títulos que se le dan"""
    IND = [getattr(x, 'ind', False) for x in L]
    L = [x.strip() for x in L]
    largos = sorted(len(x) for x in L if x and x not in heads and x not in subs)
    if W is None:
        W = largos[int(len(largos) * 0.85)] if len(largos) >= 6 else 0
    out, cur = [], ''

    def cierra():
        nonlocal cur
        if cur:
            t = re.sub(r'\s+', ' ', cur).strip()
            out.append({'n': t} if re.match(r'^(†|¹|²) N\. del T', t) else {'p': t})
            cur = ''
    ant = ''
    for k, x in enumerate(L):
        if not x:
            cierra(); ant = ''
            continue
        if x in heads or x in subs:
            cierra(); out.append({'h' if x in heads else 'c': x}); ant = ''
            continue
        if cur and x.startswith(BRK):
            cierra()
        if cur and IND[k] and ant.endswith(TERMINA):
            cierra()
        if cur and (NUEVO.match(x) and ant.endswith(TERMINA + (')',))) or (x.startswith(('† N. del T', '¹ N. del T', '² N. del T')) and cur):
            cierra()
        if cur and ant.endswith(TERMINA) and x[:1].isupper() and os.environ.get('RM_DEBUG'):
            print('UNE:', repr(ant[-50:]), '|', repr(x[:60]))
        if cur:
            if cur.endswith('-') and not cur.endswith(' -') and x[:1].islower():
                cur = cur[:-1] + x
            else:
                cur += ' ' + x
        else:
            cur = x
        ant = x
        if x.endswith(TERMINA) and len(x) < W - 6:
            cierra(); ant = ''
    cierra()
    return out


def texto(B):
    return [b['p'] for b in B if 'p' in b]


def caja(titulo, L, heads=(), W=None):
    """un recuadro: sus títulos internos pasan a ser párrafos sueltos"""
    B = parr(L, heads, (), W)
    return {'caja': titulo, 'p': [list(b.values())[0] for b in B]}


def secuencia(*partes):
    """partes: listas de líneas (se unen y se pasan a párrafos) o bloques ya hechos (dict o lista de dict), en orden"""
    out, lineas = [], []
    for x in partes:
        if isinstance(x, tuple):  # (líneas, heads, subs)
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


def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota: d['nota'] = nota
    return {'tabla': d}


SEC = []


def seccion(id, n, pags, B):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': B})


def lee_tabla_total(L):
    """«Total: x» + texto -> filas [total, efecto]"""
    filas, cur = [], None
    for x in [y.strip() for y in L]:
        m = re.match(r'^Total: (.+)$', x)
        if m:
            if cur: filas.append(cur)
            cur = [m.group(1).replace(' – ', '–'), '']
            continue
        if cur is not None and x:
            cur[1] = (cur[1][:-1] + x) if cur[1].endswith('-') and x[:1].islower() else (cur[1] + ' ' + x).strip()
    if cur: filas.append(cur)
    return filas


# ---------------------------------------------------------------------------------------------------- 1. Introducción (pp. 5-6)
seccion('a-intro', 'Introducción', '5-6', secuencia(
    S(R(6, 18) + R(7, 1),
      c=('La Magia y Otros Reinos', 'El Reino Mágico y el Reino Divino', 'El Reino Mágico y el Reino Infernal', 'El Reino Mágico y el Reino Feérico'),
      h=('¿Qué es la Magia?',))))
# («La Magia y Otros Reinos» es un título de sección; los tres reinos, subtítulos)
SEC[-1]['bloques'] = [({'h': b['c']} if b.get('c') == 'La Magia y Otros Reinos' else b) for b in SEC[-1]['bloques']]

# ---------------------------------------------------------------------------------------------------- 2. Auras Mágicas: anclajes (pp. 8-11)
FORMULA = [
    {'f': 'PUNTUACIÓN BASE DEL AURA = puntuación del aura natural + puntuación del aura preternatural'},
    {'f': 'PUNTUACIÓN DEL AURA NATURAL (máximo de 5) = la suma de todos los anclajes naturales'},
    {'f': 'PUNTUACIÓN DEL AURA PRETERNATURAL (máximo de 5) = anclaje preternatural más poderoso + 1 por cada anclaje preternatural adicional'}]
i0 = next(i for i, x in enumerate(P[9]) if x.startswith('PUNTUACIÓN BASE DEL AURA ='))
i1 = next(i for i, x in enumerate(P[9]) if x.startswith('Anclajes Naturales'))
ib = next(i for i, x in enumerate(P[10]) if x.startswith('Las auras de poder sobrenatural'))
CAJA_TEORIAS = caja('Teorías acerca de las Auras Mágicas', R(10, ib, len(P[10]) - 2), W=64)
fn = next(i for i, b in enumerate(CAJA_TEORIAS['p']) if b.startswith('† N. del T.'))
NOTA_TEORIAS = CAJA_TEORIAS['p'].pop(fn)
EJEMPLOS = caja('Ejemplos de Auras con Múltiples Anclajes', R(11, 1, len(P[11]) - 2))
HEADS_ANC = ('Anclajes', 'Anclajes Naturales', 'Anclajes Preternaturales')
SUBS_ANC = ('Agua', 'Bosques', 'Cuevas', 'Hielo', 'Viento', 'Volcanes', 'Monumentos mágicos', 'Residuos mágicos', 'Seres mágicos', 'Fuentes de vis')
seccion('a-anclajes', 'Auras mágicas y anclajes', '8-11', secuencia(
    S(R(9, 19, i0), HEADS_ANC, SUBS_ANC),
    FORMULA,
    S(R(9, i1) + R(10, 8, ib) + R(12, 1, 85), HEADS_ANC, SUBS_ANC),
    EJEMPLOS, CAJA_TEORIAS, {'n': NOTA_TEORIAS}))

# ---------------------------------------------------------------------------------------------------- 3. Variación del aura (pp. 11-15)
T_MOD = tabla('Modificador Anual del Aura', ['Efecto', 'Añadir al modificador'], [
    ['La puntuación actual del aura difiere de la puntuación base del aura', '+3 x (puntuación base del aura – puntuación actual del aura)'],
    ['El aura se ve invadida por un aura Mágica extraña más poderosa', '+2'],
    ['El aura se ve invadida por un aura Feérica extraña más poderosa', '+1'],
    ['El aura se ve invadida por un aura Divina extraña más poderosa', '-6'],
    ['El aura se ve invadida por un aura Infernal extraña más poderosa', '-2'],
    ['Actividad mágica (trabajo de laboratorio y lanzamiento de hechizos no Rituales) de una alianza típica de Primavera', '+1'],
    ['Actividad mágica (trabajo de laboratorio y lanzamiento de hechizos no Rituales) de una alianza típica de Verano', '+2'],
    ['Actividad mágica (trabajo de laboratorio y lanzamiento de hechizos no Rituales) de una alianza típica de Otoño o Invierno', '+3'],
    ['Pifia mágica beneficiosa (con una ganancia de 2 o más Puntos de Informidad)', '+1'],
    ['Pifia mágica perjudicial (con una ganancia de 2 o más Puntos de Informidad)', '-1'],
    ['Gasto de vis (3 o más peones) en el estudio, el lanzamiento de hechizos o en certamen', '+1 por cada caso'],
    ['Extracción de vis del aura', '-1 por cada caso (un magus en una estación)']])
assert P[13][65] == 'Efecto / Añadir Al Modificador' and P[13][100].startswith('Extracción de vis del aura -1')
CAJA_MOD = parr(R(13, 59, 65), (), ())
T_FORT = tabla('Tabla de Fortalecimiento del Aura', ['Total', 'Efecto'], lee_tabla_total(R(14, 62, 113)))
T_DEB = tabla('Tabla de Debilitamiento del Aura', ['Total', 'Efecto'], lee_tabla_total(R(15, 69, 119)))
IDEAS_VAR = caja('Ideas para Relatos: Variaciones del Aura', R(16, 82, 120),
                 ('Acomódate', 'Recursos perdidos', 'El peso de la realidad', 'La suerte del hechicero', 'Aire infecto', 'El secreto de la estatua', 'El tomo profético'))
seccion('a-variacion', 'Variación del aura', '11-15', secuencia(
    {'h': 'Reglas de Variación de las Auras'},
    S(R(12, 87) + R(13, 1, 59) + R(14, 1, 10), (), ()),
    {'caja': '', 'p': [b['p'] for b in CAJA_MOD]}, T_MOD,
    {'caja': '', 'p': [b['p'] for b in parr(R(14, 56, 62))]}, T_FORT,
    {'caja': '', 'p': [b['p'] for b in parr(R(15, 62, 69))]}, T_DEB,
    S(R(14, 10, 56) + R(15, 1, 21),
      ('Indicadores de las Variaciones del Aura',), ('Habitantes mágicos', 'Animales, plantas y minerales', 'Clima y aire', 'Estado anímico', 'Consciencia', 'Señales Y Habilidades Sobrenaturales')),
    IDEAS_VAR))

# ---------------------------------------------------------------------------------------------------- 4. Regiones mágicas y alianzas (pp. 14-19)
CAJA_ALINEAR = caja('Alinear un Aura', R(20, 2, 17))
seccion('a-regiones', 'Regiones mágicas y alianzas', '14-19', secuencia(
    S(R(15, 22, 62) + R(16, 1, 82), (), ()),
    {'h': 'Ventajas y Trabas para Alianzas'},
    S(R(20, 109, 130), (), ('Ventaja mayor de localización', 'Ventaja menor de localización', 'Traba menor de localización'))))

# ---------------------------------------------------------------------------------------------------- 5. Auras alineadas (pp. 16-19)
EMOCIONES = ('Agresivas', 'Despreocupadas', 'Comunicativas', 'Respetuosas')
CAJA_EJEMPLO_AURA = caja('Ejemplo: Aura Alineada', R(18, 53, 77))
T_EFECTOS = tabla('Tabla de los Efectos del Aura', ['Nivel del aura', 'Ajuste al Rasgo de Personalidad'], [['1 – 3', '+1'], ['4 – 6', '+2'], ['7 – 10', '+3']])
IDEA_UNIFORMIDAD = caja('Ideas para Relatos: Uniformidad', R(19, 107, 121))
FN_CIRCE = parr(R(20, 69, 76))
assert FN_CIRCE[0]['p'].startswith('I N. del T.')
FN_CIRCE = {'n': '¹ ' + FN_CIRCE[0]['p'][2:]}
CAJA_ALINEAR = caja('Alinear un Aura', R(20, 2, 17))
muto = [x for x in R(20, 18, 69)]
seccion('a-alineadas', 'Auras alineadas', '16-19', secuencia(
    {'h': 'Auras Alineadas'},
    S(R(17, 2, 23) + R(18, 1, 44), ('Auras que Potencian las Emociones',), ()),
    S(R(18, 45, 52) + R(19, 8, 36), (), ()),
    CAJA_EJEMPLO_AURA, T_EFECTOS,
    S(R(19, 36, 107), ('Auras Alineadas con un Arte',), ()),
    IDEA_UNIFORMIDAD,
    S([con(x, x.replace('CirceI', 'Circe¹')) for x in R(20, 18, 69)], (), ()),
    FN_CIRCE,
    S(R(20, 77, 109), ('Otras Auras Alineadas',), ()),
    CAJA_ALINEAR))
# la caja «Auras que Potencian las Emociones» es un título: se pone a mano
for b in SEC[-1]['bloques']:
    if b.get('h') == 'Auras que Potencian las Emociones':
        b['c'] = b.pop('h')

# ---------------------------------------------------------------------------------------------------- 6. El Reino Mágico: teorías y reglas (pp. 21-26)
VERANO = caja('Ideas para Relatos: El Verano Obstinado', R(23, 66, 124))
SUR = caja('Ideas para Relatos: Al Sur del Sol', R(24, 64, 130))
EMPEDOCLES = caja('En ocasiones Empédocles tenía razón', R(25, 99, 120))
HUELLAS = caja('Ideas para Relatos: Sobre las Huellas del Crimen', R(26, 83, 117))
seccion('a-reino', 'El Reino Mágico: teorías y reglas', '21-26', secuencia(
    S(R(22, 19, 51), (), ()),
    {'h': junta(R(22, 51, 53))},
    S(R(22, 53, 108) + R(23, 1, 47), (), ('Mundos Contenidos en Mundos',)),
    VERANO,
    S(R(23, 47, 66) + R(24, 1, 64), (), ('El Archipiélago Mágico', 'Las Páginas de la Historia')),
    SUR,
    S(R(25, 1, 51), (), ('Hechos y Teorías',)),
    S(R(25, 51, 99) + R(26, 1, 6), (), ('Las Reglas del Reino',)),
    EMPEDOCLES,
    S(R(26, 6, 83) + R(27, 1, 23), (), ('En el Reino Mágico', 'Regiones Mágicas', 'Poderes Mágicos', 'Desastres Mágicos')),
    HUELLAS))
for b in SEC[-1]['bloques']:
    if b.get('c') in ('Hechos y Teorías', 'Las Reglas del Reino', 'En el Reino Mágico'):
        b['h'] = b.pop('c')
# ---------------------------------------------------------------------------------------------------- 7. Fronteras y vestigios (pp. 26-27)
seccion('a-fronteras', 'Fronteras y vestigios', '26-27', secuencia(
    S(R(27, 24) + R(28, 1, 59), (), ())))

# ---------------------------------------------------------------------------------------------------- 8. Viajar por el Reino y el Vacío Crepuscular (pp. 27-32)
T_FAM = tabla('Modificador por Familiaridad', ['Familiaridad', 'Modificador por Familiaridad'], [
    ['Sabiduría Enigmática', 'puntuación'], ['Conocimiento Mágico', 'puntuación'], ['Conocimiento del Reino Mágico', '(puntuación x 3)'],
    ['Conocer el nombre o la descripción del lugar de destino', '1'], ['Haber visto el lugar de destino anteriormente', '3'],
    ['Haber visitado el lugar de destino anteriormente', '6'], ['Tener una Conexión Arcana con el lugar de destino', '15']])
T_VEL = tabla('Duración del viaje', ['Nivel de velocidad', 'Duración del viaje'], [
    ['-1 o menos', 'eterno'], ['0', 'siete años más un dado de estrés (sin pifia)'], ['3', 'siete años'], ['6', 'Anual'], ['9', 'una estación'], ['12', 'Lunar'],
    ['15', 'un día (24 horas)'], ['18', 'Solar'], ['21', 'dos horas'], ['24', 'Diámetro (2 minutos)'], ['27', 'un minuto'], ['30+', 'Momentáneo']])
F_FRONTERA = {'f': 'VIAJAR A TRAVÉS DE UNA FRONTERA: [dado de estrés + Percepción + Habilidad apropiada + bono por Forma] contra [((10 – nivel actual de la frontera del reino) x 3) – modificador por Familiaridad]'}
F_VESTIGIO = {'f': 'VIAJAR A TRAVÉS DE UN VESTIGIO: [dado de estrés + Percepción + Habilidad apropiada + bono por Forma] contra [((10 – nivel del vestigio) x 3) – modificador por Familiaridad]'}
F_VACIO = {'f': 'VIAJE POR EL VACÍO CREPUSCULAR: dado de estrés + Vitalidad + Concentración + bono por Forma'}
F_COMPRENSION = {'f': 'COMPRENSIÓN DEL CREPÚSCULO: [Inteligencia + Sabiduría Enigmática + Dado de Estrés] contra [Puntuación de Informidad o (Puntuación de Poder / 5) + Dado de Estrés]'}
NOTA_II = parr(R(29, 118, 125))
assert NOTA_II[0]['p'].startswith('II N. del T.')
NOTA_II = {'n': '² ' + NOTA_II[0]['p'][3:]}
CREPUSCULO = caja('¿Se Trata del Crepúsculo?', R(30, 38, 64))
PROV = ('Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim')
RASGOS = caja('Rasgos Positivos y Negativos', R(31, 77, 123))
SENTIDOS = caja('Los Sentidos en el Vacío', R(32, 1, 134))
seccion('a-viajar', 'Viajar y el Vacío Crepuscular', '27-32', secuencia(
    {'h': 'Viajes Mágicos'},
    S(R(28, 60, 76), (), ()), F_FRONTERA, F_VESTIGIO,
    S(R(28, 87, 101), (), ()), T_FAM,
    S(R(28, 122, 128) + R(29, 1, 17), (), ()), T_VEL,
    S(R(29, 33, 59), (), ()), F_VACIO,
    S([con(x, x.replace('mundiII', 'mundi²')) for x in R(29, 62, 104)], (), ()),
    {'h': 'El Vacío Crepuscular'},
    S([con(x, x.replace('mundiII', 'mundi²')) for x in R(29, 105, 118)] + R(30, 1, 37), (), ()),
    NOTA_II,
    CREPUSCULO,
    S(R(31, 1, 30), (), ()), F_COMPRENSION,
    S(R(31, 35, 77) + R(33, 1, 9), (), ()),
    RASGOS, SENTIDOS))

# ---------------------------------------------------------------------------------------------------- 9. Avance y Aprehensión (pp. 32-34)
T_AVANCE = tabla('Avance: la vis y lo que transforma', ['Vis', 'Transformación'], [
    ['0', 'Transforma una Virtud Menor en otra Virtud Menor, un Defecto Menor en otro Defecto Menor, una Virtud Mayor en otra Virtud Mayor, o un Defecto Mayor en otro Defecto Mayor.'],
    ['5', 'Gana una Virtud Menor y un Defecto Menor.'], ['10', 'Gana una Virtud Menor.'], ['15', 'Gana una Virtud Mayor y un Defecto Mayor.'],
    ['20', 'Transforma una Virtud Menor en una Virtud Mayor, un Defecto Menor en una Virtud Menor, o un Defecto Mayor en un Defecto Menor.'],
    ['25', 'Gana una Virtud Mayor y un Defecto Menor.'], ['30', 'Gana una Virtud Mayor.']])
seccion('a-avance', 'Avance y Aprehensión', '32-34', secuencia(
    {'h': 'Avance'},
    S(R(33, 10, 40), (), ()), T_AVANCE,
    S(R(33, 59, 63), (), ()),
    {'h': junta(R(33, 63, 65))},
    S(R(33, 65, 122) + R(34, 1, 19), (), ()),
    {'h': 'Aprehensión'},
    S(R(34, 20, 63), (), ())))

# ---------------------------------------------------------------------------------------------------- 10. Hechizos y guías (pp. 16-17 y 33-35)
TEC = {'Cr': 'Creo', 'In': 'Intellego', 'Mu': 'Muto', 'Pe': 'Perdo', 'Re': 'Rego'}
FORMA = {'Vi': 'Vim', 'Im': 'Imaginem', 'Aq': 'Aquam', 'Au': 'Auram', 'He': 'Herbam', 'Ig': 'Ignem', 'Co': 'Corpus', 'An': 'Animal', 'Me': 'Mentem', 'Te': 'Terram'}
NOMBRES = {'Alimentar las raíces de la Alianza': 1, 'Estratificar las realidades etéreas': 1, 'Desvestir las realidades etéreas': 1, 'La ubicación del literato': 1,
           'Idolatrar la isla mágica': 1, 'Vislumbrar el camino en el vacío': 1, 'Comprender el portal místico': 1, 'La antorcha a través de los reinos': 1,
           'Visiones del olimpo': 1, 'El parpadeo de fortuna': 1, 'El descanso del momento eterno': 1, 'La madriguera del tejón': 2, 'Las raudas alas de los días': 2}
TITULOS_G = ('Nuevas guías de Creo Vim', 'Nuevos hechizos de Creo Vim', 'Nuevas guías de Intellego Vim', 'Nuevas guías de Perdo Vim', 'Nuevos hechizos de Perdo Vim',
             'Nuevas guías de Creo', 'Nuevos hechizos de Creo', 'Nuevas guías de intellego', 'Nuevos hechizos de Intellego', 'Nuevas guías de Muto', 'Nuevos hechizos de Muto',
             'Nuevas guías de Perdo', 'Nuevos hechizos de Perdo', 'Nuevas guías de Rego', 'Nuevos hechizos de Rego')
HECHIZOS = []


def hechizos_de(plano):
    """plano: [(línea, página impresa)] -> bloques; los hechizos se leen de uno en uno y se guardan en HECHIZOS"""
    out, pend, i = [], [], 0
    plano = [(x, p) for x, p in plano]
    while i < len(plano):
        l, p = plano[i]
        l = l.strip()
        if l in NOMBRES:
            if pend:
                out += parr([x for x, _ in pend], (), TITULOS_G); pend = []
            nombre = ' '.join(plano[j][0].strip() for j in range(i, i + NOMBRES[l]))
            i += NOMBRES[l]
            tl = plano[i][0].strip(); i += 1
            m = re.match(r'^([A-Z][a-z])([A-Z][a-z])(?:\(([A-Z][a-z])\))?\s*(\d+|General)$', tl)
            assert m, tl
            al = plano[i][0].strip(); i += 1
            ma = re.match(r'^A: (.+), D: (.+), O: (.+?)(, Ritual)?$', al)
            assert ma, al
            req = None
            if plano[i][0].strip().startswith('Requisito:'):
                req = plano[i][0].strip().split(':')[1].strip(); i += 1
            desc = []
            while not plano[i][0].strip().startswith('(Base') and not plano[i][0].strip().startswith('(Efecto base'):
                desc.append(plano[i][0]); i += 1
            base = plano[i][0].strip(); i += 1
            D = [b['p'] for b in parr(desc)]
            tec, forma, fr = TEC[m.group(1)], FORMA[m.group(2)], FORMA.get(m.group(3)) if m.group(3) else None
            nivel = m.group(4)
            out += [{'c': nombre}, {'f': tl.replace('CrAq50', 'CrAq 50')}, {'f': al}] + ([{'f': 'Requisito: ' + req}] if req else []) + [{'p': d} for d in D] + [{'n': base}]
            HECHIZOS.append({'n': nombre, 'tec': tec, 'forma': forma, 'nivel': nivel, 'pag': p, 'alc': ma.group(1), 'dur': ma.group(2), 'obj': ma.group(3),
                             'rit': bool(ma.group(4)), 'req': req or fr, 'desc': D, 'base': base})
            continue
        pend.append((l, p)); i += 1
    if pend:
        out += parr([x for x, _ in pend], (), TITULOS_G)
    return out


def sin_requisito(L):
    out = []
    for x in L:
        if x.strip() == '(Requisito)' and out:
            out[-1] = con(out[-1], out[-1].rstrip() + ' (Requisito)')
        else:
            out.append(x)
    return out


pl_aura = [(x, 16) for x in sin_requisito(R(17, 49, 122))]
pl_reino = ([(x, 33) for x in sin_requisito(R(34, 65, 117))] + [(x, 34) for x in sin_requisito(R(35, 1, 110))] + [(x, 35) for x in sin_requisito(R(36, 1, 111))])
seccion('a-hechizos', 'Hechizos y guías nuevos', '16 y 33-35', [{'h': 'Nuevos Hechizos y Guías para Auras'}] + hechizos_de(pl_aura)
        + [{'h': 'Nuevos Hechizos y Guías del Reino Mágico'}] + hechizos_de(pl_reino))


def main():
    D = {'fuente': FUENTE, 'sec': SEC}
    open(SALIDA, 'w', encoding='utf8', newline='').write(json.dumps(D, ensure_ascii=False, indent=1) + '\n')
    print('pestañas:', len(SEC), '| hechizos:', len(HECHIZOS))
    for s in SEC:
        print(' ', s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')


if __name__ == '__main__':
    main()
