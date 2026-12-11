"""La Casa Ex Miscellanea de «Casas de Hermes: Societates» (cap. IV, pp. 141-192) para la página «Casa Ex Miscellanea» de Ayudas de
juego (js/app/saga/exmiscellanea.js): data/exmiscellanea.json.

  python -X utf8 herramientas/exmiscellanea_societates.py

Lee libros/es/hoh-s.pdf con pdftotext -raw (orden de la maquetación), páginas 142 a 193 del PDF (la impresa es una menos). Solo se toman
los datos de la Casa, sus reglas y sus ocho tradiciones, tal cual lo dice el libro (la historia pura, las Virtudes y Defectos, que ya están
en el compendio, y los hechizos, que van al catálogo, no están). Cada sección dice dónde empieza y dónde acaba (por el principio de una
línea), qué títulos lleva, qué recuadros y tablas hay y qué trozos se saltan. Los párrafos que el PDF corta en líneas (columnas) se unen.
Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G

RAIZ = G.RAIZ
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-s.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'exmiscellanea.json')
FUENTE = '«Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)'
F = G.F

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-raw', '-f', '142', '-l', '193', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    L = [l.rstrip() for l in t.replace('\x0c', '\n').split('\n')]
    L = [l for l in L if l.strip() and not re.fullmatch(r'\d{1,3}', l.strip()) and l.strip() != 'CAPÍTULO']
    L, FN = notas(L)
    return une2(L), FN

# notas al pie: líneas sueltas que el PDF deja en medio del texto; se sacan y se vuelven a poner detrás del párrafo que las cita
PIES = ['1 En el original', '2 Antiguo', '3 Del italiano', '4 Del galés', '5 El singular', '6 Dunoding', '* En 1220, el príncipe', '7 En Ars', '** En Iberia', '*** Del griego', '8 Rey que',
        '9 Del latín', '10 Nótese', '11 Transliteración', '12 La tradición', '13 El Argo', '14 Ulises']
def notas(L):
    FN, out, i = {}, [], 0
    while i < len(L):
        l = L[i]
        k = next((p for p in PIES if l.startswith(p)), None)
        if not k: out.append(l); i += 1; continue
        t = l.strip(); i += 1
        while i < len(L) and not re.search(r'[.»)]$', t):
            t = (t[:-1] + L[i].strip()) if t.endswith('-') else t + ' ' + L[i].strip(); i += 1
        FN[k.split(' ')[0]] = t
    return out, FN

# títulos que el PDF parte en dos líneas
DOS = [('El gobierno de', 'la casa Ex Miscellanea', 'El gobierno de la casa Ex Miscellanea'),
       ('Los rudimentos de las habilidades', 'sobrenaturales', 'Los rudimentos de las habilidades sobrenaturales')]
def une2(L):
    out, i = [], 0
    while i < len(L):
        d = next((x for x in DOS if L[i].strip() == x[0] and i + 1 < len(L) and L[i + 1].strip() == x[1]), None)
        if d: out.append(d[2]); i += 2; continue
        out.append(L[i]); i += 1
    return out

def ix(L, txt, desde=0, exacta=False):
    if txt.endswith('$'): txt, exacta = txt[:-1], True
    for i in range(desde, len(L)):
        s = L[i].strip()
        if (s == txt) if exacta else s.startswith(txt): return i
    raise SystemExit('no encuentro: ' + txt)

def vuelca(B, ancho=100):
    for b in B:
        k = list(b.keys())[0]; v = b[k]
        if k == 'caja': v = b['caja'] + ' [' + str(len(b['p'])) + '] ' + ' || '.join(x[:50] for x in b['p'])
        if k == 'l': v = str(len(v)) + ' items: ' + ' || '.join(x[:40] for x in v)
        if k == 'tabla': v = b['tabla']['t'] + ' (' + str(len(b['tabla']['filas'])) + ' filas)'
        s = str(v)
        print(k, '|', s[:ancho], ('...' + s[-45:]) if len(s) > ancho + 45 else '')

def corta(L, a, b, exacta=False):
    i = ix(L, a, 0, exacta)
    j = ix(L, b, i + 1) if b else len(L)
    return L[i:j]

def seccion(L, ini, fin, H, C, quita=(), cajas=(), bloques=()):
    """L: las líneas del capítulo; ini/fin: dónde empieza y acaba la sección (línea que empieza por…); H/C: títulos mayores y menores;
    quita: (a, b) trozos que se saltan (de la línea a hasta la b, sin incluirla); cajas: (título, a, b) recuadros, que van detrás del párrafo en
    curso; bloques: (marca, bloque, a, b) bloques ya hechos (tablas) que sustituyen al trozo a..b"""
    S = corta(L, ini, fin)
    marcas, extra = [], []
    for k, (a, b) in enumerate(quita):
        i = ix(S, a); j = ix(S, b, i + 1) if b else len(S)
        S = S[:i] + S[j:]
    for k, (tit, a, b) in enumerate(cajas):
        i = ix(S, a); j = ix(S, b, i + 1) if b else len(S)
        cuerpo = S[i:j]
        extra.append(('caja', tit, cuerpo)); S = S[:i] + ['⟦%d⟧' % (len(extra) - 1)] + S[j:]
    for k, (bl, a, b) in enumerate(bloques):
        i = ix(S, a); j = ix(S, b, i + 1) if b else len(S)
        extra.append(('bloque', bl, None)); S = S[:i] + ['⟦%d⟧' % (len(extra) - 1)] + S[j:]
    toks = ['⟦%d⟧' % k for k in range(len(extra))]
    P = G.parrafos(S, tuple(H) + tuple(C) + tuple(toks))
    B = []
    for p in P:
        if p in toks:
            kind, x, cuerpo = extra[int(p[1:-1])]
            if kind == 'caja': B.append({'caja': x, 'p': [re.sub(r'\s+', ' ', y).strip() for y in G.parrafos(cuerpo[1:] if cuerpo and cuerpo[0].strip() == x else cuerpo)]})
            else: B.append(x)
        elif p in H: B.append({'h': p})
        elif p in C: B.append({'c': p})
        elif p.startswith(F): B.append({'f': p[len(F):].strip()})
        else:
            m = re.match(r'^(\d{1,2}) (?=[A-ZÁÉÍÓÚ«])', p)
            B.append({'n': p} if m and int(m.group(1)) < 20 and p.endswith('.') else {'p': p})
    return B

def junta(B):
    """un párrafo que empieza en minúscula sigue al anterior (lo cortó una página, una columna o un recuadro)"""
    out = []
    for b in B:
        if isinstance(b.get('p'), str) and b['p'][:1].islower():
            k = len(out) - 1
            while k >= 0 and not isinstance(out[k].get('p'), str) and ('caja' in out[k] or 'tabla' in out[k] or 'n' in out[k]): k -= 1
            if k >= 0 and isinstance(out[k].get('p'), str):
                out[k]['p'] += ' ' + b['p']; continue
        out.append(b)
    return out

HC = ['Puntos clave', 'Historia', 'Cultura', 'Personajes', 'Magia', 'Rumores y habladurías', 'El nombre «Ex Miscellanea»', 'El gobierno de la casa Ex Miscellanea',
      'Habilidades sobrenaturales', 'Los rudimentos de las habilidades sobrenaturales', 'El primus Ex Miscellanea', 'Ideas para sagas: el niño rey', 'Habilidades aceleradas',
      'Diseñar habilidades sobrenaturales', 'Habilidades sobrenaturales de ejemplo', 'Invocar animales', 'Silbo de viento', 'Fertilidad', 'Habilidades predilectas',
      'Magi Ex Miscellanea sin Habilidades mayores sobrenaturales', 'Magi Ex Miscellanea', 'Magi orbi', 'Compañeros con el Don', 'Compañeros míticos', 'Nueva Virtud', 'Lanzamiento exótico',
      'Nuevos Defectos', 'Poderes defectuosos', 'Vulnerable a los remedios', 'Tradiciones de la Casa Ex Miscellanea', 'Señores de las bestias', 'Damhadh-Duidsan', 'Arúspices herméticos',
      'Caraítas', 'Malocchi3', 'Scinnfolk (compañeras con el Don)', 'Tempestariae (brujas del clima)', 'Brujas de tesalia', 'Adaptar las tradiciones', 'Columbae',
      'El traje talar del amanecer ceniciento', 'El destino de Cad Gadu', 'Nueva virtud: custodia', 'Nueva virtud: magia anular', 'Defecto: condición necesaria', 'Guías para las protecciones mágicas',
      'Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim', 'Donatores requietis aeternae', 'El culto a los muertos', 'La fundación de la tradición',
      'Incorporación a la orden', 'Bautismo', 'Dar descanso a los muertos', 'Costumbres de los donatores', 'Organización', 'La vigilancia de la casa guernicus', 'Nueva virtud: destierro',
      'Apariciones de santos', 'Virtudes y defectos típicos', 'Hechizos típicos', 'Hacerlo por las malas', 'El culto a Orfeo', 'La leyenda de Orfeo', 'Los pasos de Orfeo', 'El culto a Orfeo en la saga',
      'Nueva virtud: bendición del humor', 'Nueva virtud: magia órfica', 'Defecto: restricción (vínculo emocional)', 'Hechizos órficos', 'Pharmacopolae', 'El herbario de Cratero',
      'Ideas para relatos: relacionarse con los mundanos', 'Profesión apotecario', 'Nueva virtud: herbología mítica', 'Nueva virtud: estaquillar', 'El linaje de Pralix',
      'Relatos relacionados con el linaje de Pralix', 'Introducir en las Artes a un brujo', 'Virtudes herméticas', 'Inclusión de los brujos en la Orden', 'Formación conjunta de aprendices',
      'Los pralicianos y el espionaje', 'Nueva habilidad sobrenatural: comprensión mágica*', 'Otros intereses mágicos', 'Nueva guía para hechizos', 'Rego Vim', 'Nuevos hechizos',
      'Nueva habilidad de hechizo dominado: desmadejar', 'Nueva habilidad de hechizo dominado: refutar', 'Magi rústicos', 'Bonificaciones por el diseño y las inscripciones',
      'Nueva virtud: magia artesanal', 'Nueva virtud: foci de hechizos', 'Defecto: magia espontánea débil', 'Saḥirs herméticos', 'Relaciones con los saḤirs no', 'Los yinn',
      'Nueva virtud: SiḤr', 'Wahhab, un yinnī de ejemplo', 'Modificadores a la negociación', 'Tareas típicas para los saḥirs', 'Los saḥirs en la saga', 'La ira de Suleimán sobre el yinnī',
      'Seirenes', 'Magia hermética', 'Las islas de las sirenas', 'Las seirenes en la saga', 'Nueva virtud: canto de sirena', 'Telsiepia12']


# ---------- utilidades sobre la lista de bloques ----------
def tx(b):
    return b[list(b)[0]] if list(b)[0] in ('p', 'c', 'h', 'n', 'f') else ''
def ib(W, pre, desde=0):
    for i in range(desde, len(W)):
        if tx(W[i]).startswith(pre): return i
    raise SystemExit('no encuentro bloque: ' + pre)
def une(W, a, b, sep=' '):
    """el bloque que empieza por b sigue al que empieza por a: se unen y b desaparece"""
    i = ib(W, a); j = ib(W, b)
    k = list(W[i])[0]; W[i][k] = (W[i][k].rstrip() + sep + tx(W[j]).lstrip()).strip()
    del W[j]
def parte(W, pre, marca, quita=True):
    """parte el bloque que empieza por pre en la marca; la segunda mitad (sin la marca) pasa a ser el bloque siguiente"""
    i = ib(W, pre); k = list(W[i])[0]; t = W[i][k]; m = t.index(marca)
    W[i][k] = t[:m].rstrip(); W.insert(i + 1, {k: t[m + (len(marca) if quita else 0):].lstrip()})
def caja(W, cab, n, titulo=None, desde=0):
    """el título que empieza por cab y los n párrafos siguientes pasan a ser un recuadro"""
    i = ib(W, cab, desde); t = titulo or tx(W[i])
    ps = [tx(b) for b in W[i + 1:i + 1 + n]]
    W[i:i + 1 + n] = [{'caja': t, 'p': ps}]
def mueve(W, a, n, antes, desde=0):
    """los n bloques desde el que empieza por a se mueven delante del que empieza por antes"""
    i = ib(W, a, desde); x = W[i:i + n]; del W[i:i + n]
    j = ib(W, antes); W[j:j] = x
def etiquetas(W):
    """«Virtud mayor no hermética:» + «Invocar Animales.» => una línea en negrita"""
    out, i = [], 0
    while i < len(W):
        b = W[i]
        if 'p' in b and b['p'].endswith(':') and len(b['p']) < 45 and i + 1 < len(W) and 'p' in W[i + 1]:
            out.append({'f': b['p'] + ' ' + W[i + 1]['p']}); i += 2
        else: out.append(b); i += 1
    return out
def niv(W, hs):
    """los títulos de hs pasan a ser de primer nivel"""
    return [{'h': b['c']} if 'c' in b and b['c'] in hs else b for b in W]
MARCAS = {'1': 'procedemos1', '2': 'ogámico2', '3': 'Los malocchi son una tradición de magi italianos', '4': 'swynwyr4', '5': '«palomas»5', '6': 'Dunoding6', '*': 'Gwynedd*', '7': 'Thule7', '**': 'religiosas**', '***': 'Adelphixis***',
          '8': 'VI8', '9': 'rusticani9', '10': 'esfuerzo10', '11': 'seirenes11', '12': 'Telsiepia12', '13': 'Argo13', '14': 'fácilmente14'}
def pies(W, FN):
    """pone cada nota al pie detrás del párrafo que la cita (el número va pegado a una palabra)"""
    out = []
    for b in W:
        out.append(b)
        t = b.get('p') if isinstance(b.get('p'), str) else (' '.join(b['p']) if 'caja' in b else '')
        for k, m in MARCAS.items():
            if m in t and k in FN:
                n = FN[k] if k.startswith('*') else k + '. ' + FN[k][len(k):].strip()
                out.append({'n': n})
    return out

def titulo_de(W, pre, titulo, k='c'):
    """el bloque empieza con un título pegado al texto: se separa en título y párrafo"""
    i = ib(W, pre); t = W[i]['p']; W[i:i + 1] = [{k: titulo}, {'p': t[len(titulo):].strip()}]
def quita(W, a, b=None):
    """se saltan los bloques desde el que empieza por a hasta el que empieza por b (sin incluirlo); sin b, solo el de a"""
    i = ib(W, a); j = ib(W, b, i + 1) if b else i + 1
    del W[i:j]
def trozo(W, a, b=None, desde=0):
    i = ib(W, a, desde); j = ib(W, b, i + 1) if b else len(W)
    return [dict(x) if 'caja' not in x else x for x in W[i:j]]

INTRO = ('La Casa Ex Miscellanea es la más grande de las doce Casas de la Orden y, sin embargo, es la que menos prestigio y reconocimiento tiene entre el resto de magi. '
         'Esto se debe a que, a diferencia de las otras Casas, no comparte ni está unida por ningún concepto, ascendencia, creencia, culto ni filosofía. En su lugar, esta Casa '
         'está compuesta por numerosos linajes, cultos mistéricos y societates, cada uno con su propia historia, cultura y magia. Este capítulo se divide en dos partes: la primera '
         'proporciona al lector algunos datos generales de la Casa y la segunda describe ocho tradiciones de la Casa Ex Miscellanea.')
CITA = ('«La Orden ha dado de lado a nuestro ejército; nos ha utilizado para derrotar a sus enemigos y ahora quiere que regresemos a los sotos y las montañas de las que procedemos1. '
        '¡Pero no vamos a hacerlo! Podríamos volver a ser brujos y brujas, pero hemos demostrado nuestro poder contra un enemigo a quien la mismísima Orden temía enfrentarse. '
        '¡Si hay que obligarlos a que nos reconozcan como iguales, seremos la vara quebrada que los fuerce a hacerlo!»')

def parches(W):
    parte(W, 'Dejamos en manos del narrador', ' 145 ')               # el final de «Ideas para sagas» y la continuación de la Habilidad
    une(W, 'Todas las Virtudes sobrenaturales creadas', 'Ex Miscellanea esta Habilidad esté')
    une(W, 'Para utilizar la Habilidad, el jugador', 'bono de penetración, que se calcula')
    i = ib(W, 'sin Habilidades mayores sobrenaturales'); W[i]['p'] = W[i]['p'][len('sin Habilidades mayores sobrenaturales'):].strip()
    titulo_de(W, 'Tradiciones de la Casa Ex Miscellanea La Casa', 'Tradiciones de la Casa Ex Miscellanea')
    return W

def casa(W):
    S = [{'p': INTRO}, {'h': 'Puntos clave'}]
    S += [{'f': tx(b)} for b in trozo(W, 'Población:', 'Historia')]
    S.append({'caja': '', 'p': [CITA, '— Pralix filia Tytalus, año 816']})
    S.append({'h': 'Cultura'})
    S += trozo(W, 'A pesar de sus raíces', 'Rumores y habladurías')
    c = trozo(W, 'Rumores y habladurías', 'De hecho, casi no se puede'); caja(c, 'Rumores y habladurías', len(c) - 1)
    S += trozo(W, 'De hecho, casi no se puede', 'El gobierno de la casa')
    S += c
    S += niv(trozo(W, 'El gobierno de la casa', 'El nombre «Ex Miscellanea»'), ['El gobierno de la casa Ex Miscellanea'])
    c = trozo(W, 'El nombre «Ex Miscellanea»', 'Magia'); caja(c, 'El nombre «Ex Miscellanea»', len(c) - 1); S += c
    c = trozo(W, 'El primus Ex Miscellanea', 'Ideas para sagas'); caja(c, 'El primus Ex Miscellanea', len(c) - 1); S += c
    c = trozo(W, 'Ideas para sagas', 'Para utilizar la Habilidad'); caja(c, 'Ideas para sagas', len(c) - 1); S += c
    return S

TABLA_ACEL = {'t': 'Habilidades aceleradas', 'cab': ['Concepto', 'Valor'], 'filas': [
    ['Total de lanzamiento', 'Característica + Habilidad + modificador del aura + tirada de dado'],
    ['Factor de dificultad', 'Varía en función de lo que se quiera conseguir con el efecto'],
    ['Total de penetración', 'Total de lanzamiento + bono de penetración – factor de dificultad'],
    ['Nivel del hechizo equivalente', '5 × Habilidad'],
    ['Límite al uso de vis', 'Puntuación de la Habilidad'],
    ['Aumento de la puntuación de lanzamiento por vis', '+1 por peón']]}

def magia(W):
    S = [{'h': 'Magia'}]
    S += trozo(W, 'La mayoría de las tradiciones de la Casa', 'Habilidades sobrenaturales')
    S += niv(trozo(W, 'Habilidades sobrenaturales', 'El primus Ex Miscellanea'), ['Habilidades sobrenaturales'])
    S += trozo(W, 'Para utilizar la Habilidad', 'Habilidades aceleradas')
    c = trozo(W, 'Habilidades aceleradas', 'Total de lanzamiento:'); caja(c, 'Habilidades aceleradas', len(c) - 1); S += c
    S.append({'tabla': TABLA_ACEL})
    S += trozo(W, 'Diseñar habilidades sobrenaturales', 'Habilidades sobrenaturales de ejemplo')
    S += trozo(W, 'Habilidades predilectas', 'Personajes')
    c = [{'c': 'Magi Ex Miscellanea sin Habilidades mayores sobrenaturales'}] + trozo(W, 'Todos los magi Ex Miscellanea tienen que coger', 'Puntuación en la Habilidad')[:2]
    caja(c, 'Magi Ex Miscellanea sin', 2); S += c
    return S

def personajes(W):
    i = ib(W, 'Personajes', ib(W, 'Habilidades predilectas'))
    S = [{'h': 'Personajes'}] + trozo(W[i:], 'Hay varios tipos', 'Nueva Virtud')
    return S

def retitula(W, cab, resto, titulo=None):
    """el título (c) cab está partido: las primeras palabras del párrafo siguiente (resto) son el final del título"""
    i = ib(W, cab); t = W[i + 1]['p']
    assert t.startswith(resto), resto
    W[i]['c'] = titulo or (W[i]['c'] + ' ' + resto); W[i + 1]['p'] = t[len(resto):].strip()

def caja_antes(W, ini, titulo):
    """recuadro cuyo título viene detrás del texto: desde el bloque que empieza por ini hasta el título (c) inclusive"""
    i = ib(W, ini); j = ib(W, titulo, i)
    ps = [tx(x) for x in W[i:j] if 'p' in x]
    W[i:j + 1] = [{'caja': titulo, 'p': ps}]

def lista_koldun(S):
    return S

def tradiciones(W):
    S = [{'h': 'Tradiciones de la Casa Ex Miscellanea'}]
    S += trozo(W, 'La Casa Ex Miscellanea alberga una serie', 'Señores de las bestias')[:1]
    T = trozo(W, 'Señores de las bestias', 'Columbae')
    une(T, 'Fueron una de las primeras', 'Basilicus e Immanola')
    une(T, 'Las herbolarias y las curanderas', 'sus conocimientos de magia natural')
    une(T, 'Los bardos bretones', 'Tocando sus arpas')
    for b in T:
        if b.get('c') == 'Malocchi3': b['c'] = 'Malocchi'
    T = etiquetas(T)
    # «Adaptar las tradiciones»: seis tradiciones sueltas, en lista
    i = ib(T, 'Adaptar las tradiciones'); sueltas = T[i + 2:]
    T = T[:i + 2] + [{'l': [tx(x) for x in sueltas]}]
    S += T
    return S

def columbae(W):
    T = trozo(W, 'Columbae', 'Donatores requietis aeternae')
    parte(T, 'Siendo como son galesas', ' Lo que hizo que', quita=False)
    une(T, 'Siendo como son galesas', 'entre sus hijos varones')
    une(T, 'Cad Gadu está rodeada', 'y que, en virtud de su edad')
    S = trozo(T, 'Los swynwyr', 'Puntos clave') + [{'h': 'Puntos clave'}] + etiquetas(trozo(T, 'Tribunales preferidos', 'Historia'))
    S.append({'h': 'Cultura'})
    caja_antes(T, 'Lo que hizo que', 'El traje talar del amanecer ceniciento')
    cult = trozo(T, 'La tradición de las columbae tiene', 'Personajes')
    box = [x for x in cult if 'caja' in x]; cult = [x for x in cult if 'caja' not in x]
    S += cult + box
    S.append({'h': 'Personajes'})
    S += trozo(T, 'La magia de las columbae se basa', 'Nueva virtud: custodia')
    i = ib(T, 'El destino de Cad Gadu'); ps = [tx(x) for x in T[i + 1:i + 3]]
    S.append({'caja': 'El destino de Cad Gadu', 'p': ps})
    j = ib(T, 'Aquí se compendian')
    S.append({'c': 'Guías para las protecciones mágicas'})
    S.append({'p': tx(T[j])}); S.append({'p': tx(T[j + 1])})
    return S

def donatores(W):
    T = trozo(W, 'Donatores requietis aeternae', 'El culto a Orfeo')
    titulo_de(T, 'Donatores requietis aeternae Los donatores', 'Donatores requietis aeternae')
    retitula(T, 'Dar descanso a los muertos', 'vivientes')
    retitula(T, 'Costumbres de los donatores', 'requietis aeternae')
    une(T, 'Muchos miembros de la tradición creen que detrás', 'los donatores requietis aeternae, en cambio')
    S = [T[1]] + [{'h': 'Puntos clave'}] + etiquetas(trozo(T, 'Tribunales preferidos', 'Historia'))
    S.append({'h': 'Cultura'})
    S += trozo(T, 'El objetivo principal', 'Personajes')[0:0]
    S += niv(trozo(T, 'El objetivo principal', 'Personajes'), [])[:0]
    cu = trozo(T, 'El objetivo principal', 'Personajes')
    S += cu[1:] if cu and 'c' in cu[0] else cu
    S.append({'h': 'Personajes'})
    S += trozo(T, 'Cuando un miembro de los donatores', 'Nueva virtud: destierro')
    S += trozo(T, 'Apariciones de santos', 'Aunque en 1220 son los parentes')
    S += trozo(T, 'Aunque en 1220 son los parentes', 'conocimientos de los reinos')
    S += trozo(T, 'Virtudes y defectos típicos')
    return S

def orfeo(W):
    T = trozo(W, 'El culto a Orfeo', 'Pharmacopolae')
    une(T, 'Si este ritual existiera', 'Castas, página 81')
    S = [T[1], {'h': 'Puntos clave'}] + etiquetas(trozo(T, 'Tribunales preferidos', 'Historia'))
    S.append({'h': 'Cultura'})
    S += trozo(T, 'El culto a Orfeo es similar', 'La leyenda de Orfeo')
    caja(T, 'La leyenda de Orfeo', 5)
    caja(T, 'Los pasos de Orfeo', 3)
    S += [x for x in T if 'caja' in x]
    S.append({'h': 'Personajes'})
    S += trozo(T, 'Los miembros del culto órfico', 'Nueva virtud: bendición')
    S += trozo(T, 'El culto a Orfeo en la saga', 'Por ejemplo, un personaje con el Defecto') if False else []
    i = ib(T, 'El culto a Orfeo en la saga'); j = ib(T, 'o no, un enemigo según el Defecto')
    S += T[i:j]
    S.append({'c': 'Hechizos órficos'})
    S.append({'p': tx(T[ib(T, 'A continuación se muestra una breve lista')])})
    return S

def pharmacopolae(W):
    T = trozo(W, 'Pharmacopolae', 'El linaje de Pralix')
    une(T, 'Cratero transmitió sus conocimientos a sus pupilos.', 'Los pharmacopolae, comúnmente')
    une(T, 'En general, solo transmiten sus conocimientos', 'de Herbología Mítica y que no saben')
    S = [T[1], {'h': 'Puntos clave'}] + etiquetas(trozo(T, 'Tribunales preferidos', 'Historia'))
    S.append({'h': 'Cultura'})
    S += trozo(T, 'Cratero transmitió sus conocimientos', 'El herbario de Cratero')
    i = ib(T, 'El herbario de Cratero'); n = 5
    S += trozo(T, 'Al buscar aprendices', 'Personajes')
    S.append({'caja': 'El herbario de Cratero', 'p': [tx(x) for x in T[i + 1:i + 6]]})
    S.append({'h': 'Personajes'})
    S += trozo(T, 'Los pharmacopolae practican un tipo', 'Factor de dificultad Efectos curativos')
    S += trozo(T, 'Profesión apotecario', 'Nueva virtud: herbología mítica')
    j = ib(T, 'relacionarse con los mundanos')
    S.append({'caja': 'Ideas para relatos: relacionarse con los mundanos', 'p': [tx(T[j])[len('relacionarse con los mundanos'):].strip(), tx(T[j + 1])]})
    return S

def pralix(W):
    T = trozo(W, 'El linaje de Pralix', 'Magi rústicos')
    parte(T, 'Además de este interés teórico', ' Relatos relacionados con el linaje de Pralix ')
    une(T, 'Además de este interés teórico', 'en la Orden a través de la Casa Ex Miscellanea')
    parte(T, 'el Código de Hermes no sanciona', ' Este recuadro resume', quita=False)
    une(T, 'Sin embargo, si el brujo insiste', 'el Código de Hermes no sanciona')
    une(T, 'Sin embargo, si el brujo insiste', 'consiguen introducirse en las Artes casi')
    parte(T, 'Si el total es menor que el nivel', ' Si el total es igual o mayor que el nivel,')
    S = [T[1], {'h': 'Puntos clave'}] + etiquetas(trozo(T, 'Tribunales preferidos', 'Historia'))
    S.append({'h': 'Cultura'})
    S += trozo(T, 'Los magi pralicianos', 'Emocionado por los rumores')[0:2]
    i = ib(T, 'Emocionado por los rumores')
    S.append({'caja': 'Relatos relacionados con el linaje de Pralix', 'p': [tx(x) for x in T[i:i + 5]]})
    S += trozo(T, 'Algunos sospechan que el linaje', 'Inclusión de los brujos')
    S.append({'c': 'Inclusión de los brujos en la Orden'})
    S += trozo(T, 'Cuando un hechicero quiere unirse', 'Este recuadro resume')
    S.append({'caja': 'Introducir en las Artes a un brujo', 'p': [
        tx(T[ib(T, 'Este recuadro resume')]) + ' ' + tx(T[ib(T, 'La maga compara su total')]),
        'Nivel requerido para introducir a un brujo en las Artes: 5 x (la suma de las puntuaciones de todas las Habilidades sobrenaturales)',
        'Nivel mínimo por Habilidad: 10 si la Habilidad deriva de una Virtud menor y 30 si deriva de una Virtud mayor',
        'Total de laboratorio de Intellego Vim y resultado de la estación:',
        'Si el total es menor que el nivel, no se puede introducir al brujo en las Artes',
        'Si el total es igual o mayor que el nivel, se introduce al brujo en las Artes y pierde todas sus Habilidades sobrenaturales',
        'Si el total es igual o mayor que el doble del nivel, se introduce al brujo en las Artes y convierte una o todas sus Habilidades sobrenaturales en Virtudes herméticas']})
    S.append({'caja': 'Virtudes herméticas', 'p': [tx(T[ib(T, 'Si la maga praliciana es capaz')])]})
    S += trozo(T, 'Si el brujo logra introducirse', 'Formación conjunta de aprendices')
    S += trozo(T, 'Formación conjunta de aprendices', 'Personajes')
    S.append({'h': 'Personajes'})
    S.append(T[ib(T, 'Los filii Pralicis no son de la sangre')])
    S += trozo(T, 'Otros intereses mágicos', 'Nuevos hechizos')
    # los dos hechizos nuevos (Desenmascarar a la bruja pagana, Silenciar la lengua maldiciente) van al catálogo (exmiscellanea_catalogo.py);
    # las dos habilidades de hechizo dominado vienen pegadas a ellos
    for t in ('Nueva habilidad de hechizo dominado: desmadejar', 'Nueva habilidad de hechizo dominado: refutar'):
        i = ib(T, '(Base general, +2 Voz, +2 Solar)') if 'desmadejar' in t else ib(T, 'Nueva habilidad de hechizo dominado: refutar')
        x = tx(T[i]); k = x.index(t)
        S.append({'c': t}); S.append({'p': x[k + len(t):].strip()})
    S.append({'c': 'Nueva guía para hechizos: Rego Vim'})
    S.append({'p': tx(T[ib(T, 'General: Mantiene o cancela')])})
    return S

def rusticos(W):
    T = trozo(W, 'Magi rústicos', 'Saḥirs herméticos')
    S = [T[1], {'h': 'Puntos clave'}] + etiquetas(trozo(T, 'Tribunales preferidos', 'Historia'))
    S.append({'h': 'Cultura'})
    S += trozo(T, 'Al haber tan pocos rusticani', 'Personajes')
    S.append({'h': 'Personajes'})
    S.append(T[ib(T, 'La magia artesanal de los rusticani')])
    return S

def sahirs(W):
    T = trozo(W, 'Saḥirs herméticos', 'Seirenes')
    retitula(T, 'Relaciones con los sa', 'herméticos', 'Relaciones con los saḥirs no herméticos')
    une(T, 'Ciertas Virtudes son muy útiles', 'o Afinidad con Regatear')
    une(T, 'Wahhab se puede utilizar como plantilla', 'las conexiones arcanas más potentes')
    une(T, 'Como la magia hermética carece', 'feérica, mágica o infernal')
    S = T[1:4] + [{'h': 'Puntos clave'}] + etiquetas(trozo(T, 'Tribunales preferidos', 'Historia'))
    S.append({'h': 'Cultura'})
    S += trozo(T, 'Esta tradición está profundamente', 'Personajes')
    S.append({'h': 'Personajes'})
    S += trozo(T, 'Todos los saḥirs herméticos son musulmanes', 'Nueva virtud: SiḤr')
    i = ib(T, 'Wahhab es un yinnī que habita')
    S.append({'caja': 'Wahhab, un yinnī de ejemplo', 'p': [tx(x) for x in T[i:i + 3]]})
    S += trozo(T, 'Tareas típicas para los saḥirs', 'pedirle que realice cualquier cosa')
    S.append({'tabla': {'t': 'Calidad de la fuente de un yinnī', 'cab': ['Concepto', 'Valor'], 'filas': [
        ['Calidad de la fuente de un yinnī', '3 x magnitud de Poder'], ['Máximo número de yinn que puede controlar a la vez un saḥir', 'Liderazgo (mínimo 1)']]}})
    S += trozo(T, 'Magia hermética', 'La ira de Suleimán')
    S += trozo(W, 'Los saḥirs en la saga', 'Historia')
    return S

def seirenes(W):
    T = trozo(W, 'Seirenes', None)
    une(T, 'Las seirenes ingresaron en la Orden', 'poder moderado o cualquier persona')
    une(T, 'Las sirenas eran poderosas criaturas', 'una cantaba, otra tocaba la lira')
    i = ib(T, 'Los saḥirs en la saga'); j = ib(T, 'Historia', i)
    del T[i:j]
    S = [T[1], {'h': 'Puntos clave'}] + etiquetas(trozo(T, 'Tribunales preferidos', 'Historia'))
    S.append({'h': 'Cultura'})
    S += trozo(T, 'En sus viajes, Telsiepia', 'Las islas de las sirenas')
    S.append({'c': 'Las islas de las sirenas'})
    i = ib(T, 'Las islas de las sirenas')
    S.append({'caja': 'Las islas de las sirenas', 'p': [tx(x) for x in T[i + 1:i + 5]]})
    S.pop(-2)
    S += trozo(T, 'Las seirenes en la saga', 'Personajes')
    S.append({'h': 'Personajes'})
    S += trozo(T, 'Antes de unirse a la Orden, las seirenes', 'Nueva virtud: canto de sirena')
    return S

def todo():
    L, FN = leer()
    B = seccion(L, "Puntos clave", None, [], HC)
    return B, FN

def main():
    B, FN = todo()
    parches(B)
    return B, FN

PAGS = {'casa': '141-144', 'magia': '143-149', 'personajes': '149-150', 'tradiciones': '151-153', 'columbae': '154-160', 'donatores': '161-166', 'orfeo': '167-170',
        'pharmacopolae': '171-174', 'pralix': '174-178', 'rusticos': '179-183', 'sahirs': '183-188', 'seirenes': '188-191'}
NOMBRES = {'casa': 'La Casa en 1220', 'magia': 'La magia de la Casa', 'personajes': 'Personajes', 'tradiciones': 'Las tradiciones', 'columbae': 'Columbae',
           'donatores': 'Donatores requietis aeternae', 'orfeo': 'El culto a Orfeo', 'pharmacopolae': 'Pharmacopolae', 'pralix': 'El linaje de Pralix',
           'rusticos': 'Magi rústicos', 'sahirs': 'Saḥirs herméticos', 'seirenes': 'Seirenes'}

def secciones():
    W, FN = main()
    cr = [('casa', casa), ('magia', magia), ('personajes', personajes), ('tradiciones', tradiciones), ('columbae', columbae), ('donatores', donatores), ('orfeo', orfeo),
          ('pharmacopolae', pharmacopolae), ('pralix', pralix), ('rusticos', rusticos), ('sahirs', sahirs), ('seirenes', seirenes)]
    return [(i, NOMBRES[i], pies(f(W), FN)) for i, f in cr], FN

def escribe():
    SS, FN = secciones()
    d = {'fuente': FUENTE, 'sec': [{'id': i, 'n': n, 'pags': PAGS[i], 'bloques': B} for i, n, B in SS]}
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
    return d

if __name__ == '__main__':
    d = escribe()
    for x in d['sec']: print(x['id'], len(x['bloques']), x['pags'])
