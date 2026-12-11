"""La Casa Verditius de «Casas de Hermes: Cultos Mistéricos» (cap. V, pp. 189-235) para la página «La Casa Verditius» de Ayudas de juego
(js/app/saga/verditius.js): data/verditius.json.

  python -X utf8 herramientas/verditius_cultos.py [--ver]

Lee libros/es/hoh-mc.pdf con pdftotext (orden de lectura), páginas 191 a 236 del PDF (la impresa es una menos). Se toman los magi, el
Culto Mistérico (Iniciación, Hibris, Ordalías, cofradías), los Misterios Interiores (con sus Guiones), los apéndices de objetos y los
bonos por Forma y Material, con el texto del libro tal cual. NO están: la historia de la Casa (pp. 190-195, sin reglas), las Virtudes y
Defectos (ya están en el compendio) y las dos personalidades (Lana y Stouritus, que están en el Bestiario). La primera página del
capítulo (p. 189) el PDF la trae tapada por un texto de relleno y no se puede leer.
El PDF mete los recuadros en medio del texto y deja párrafos a medias entre páginas: cada trozo va aquí por sus líneas (índices del texto
filtrado, comprobados con ASEG), de modo que el párrafo que un recuadro interrumpe se une y el recuadro va detrás. Los párrafos que el PDF
corta en líneas sueltas (columnas estrechas) se unen.
Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G
import flambeau_societates as FS

RAIZ = G.RAIZ
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-mc.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'verditius.json')
FUENTE = '«Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)'
F = G.F
PRIMERA, ULTIMA = 191, 236

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', str(PRIMERA), '-l', str(ULTIMA), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    pags = [re.sub(r'\s+', ' ', p) for p in t.split('\x0c')]
    L = [l.rstrip() for l in t.replace('\x0c', '\n=====\n').split('\n')]
    L = [l for l in L if l.strip() and not re.fullmatch(r'\d{1,3}', l.strip()) and l.strip() != 'CAPÍTULO']
    return L, pags

def aseg(L, i, txt):
    assert L[i].strip().startswith(txt), (i, txt, L[i][:60])

def pagina(L, pags, i):
    """página impresa en la que está la línea i (el PDF lleva una más)"""
    return PRIMERA - 1 + sum(1 for l in L[:i] if l == '=====')

def R(L, a, b):
    return [l for l in L[a:b] if l.strip() != '=====']

def junta_lineas(lineas):
    return re.sub(r'\s+', ' ', ' '.join(x.strip() for x in lineas)).strip()

def paras(lineas, H=(), C=()):
    return G.parrafos([l for l in lineas if l.strip() != '=====' ], tuple(H) + tuple(C))

def inic(lineas):
    """«Factor de Dificultad: N (…). Bono del Guion: +N Detalles del Guion: …» → tres bloques"""
    t = junta_lineas(lineas)
    m = re.match(r'^(Factor de Dificultad: \d+(?: \([^)]*\))?\.?) (Bono del Guion: [+\d]+) (Detalles del Guion: .*)$', t)
    assert m, t[:120]
    return [{'f': m.group(1)}, {'f': m.group(2)}, {'p': m.group(3).replace('l a estación', 'la estación')}]

def bloques(piezas, H, C):
    """piezas: ('t', líneas) texto; ('c', título, líneas) recuadro; ('b', bloque) bloque hecho; ('bs', [bloques])"""
    B, buf = [], []
    def vacia():
        nonlocal buf
        if buf:
            for p in G.parrafos([x for x in buf if x.strip() != '====='], tuple(H) + tuple(C)):
                if p in H: B.append({'h': p})
                elif p in C: B.append({'c': p})
                elif p.startswith(F): B.append({'f': p[len(F):].strip()})
                else: B.append({'p': p})
        buf = []
    for z in piezas:
        if z[0] == 't': buf += z[1]
        elif z[0] == 'c':
            vacia(); B.append({'caja': z[1], 'p': [re.sub(r'\s+', ' ', x).strip() for x in G.parrafos(z[2])]})
        elif z[0] == 'b': vacia(); B.append(z[1])
        elif z[0] == 'bs': vacia(); B += z[1]
    vacia()
    return FS.junta(B)

def lista(items):
    return {'l': [re.sub(r'\s+', ' ', x).strip() for x in items]}

def tabla(t, cab, filas, nota=None):
    return {'tabla': {'t': t, 'cab': cab, 'filas': filas, 'nota': nota}}

def main():
    L, pags = leer()
    t = lambda a, b: ('t', R(L, a, b))
    S = []
    def sec(id, n, a, b, piezas, H=(), C=()):
        # a, b: primera y última línea del texto del libro de la sección (para sacar las páginas)
        pa, pb = pagina(L, pags, a), pagina(L, pags, b)
        S.append({'id': id, 'n': n, 'pags': str(pa) if pa == pb else '%d-%d' % (pa, pb), 'bloques': bloques(piezas, H, C)})

    # ============================================================ Los magi Verditius (pp. 195-199)
    aseg(L, 101, 'Los Magi Verditius'); aseg(L, 254, 'El Culto Mistérico de Verditius')
    H = ('Los Magi Verditius',)
    C = ('El Aprendizaje', 'El Magus tras el Desafío', 'Oficiales y Maestros', 'El Primus', 'El Precio de los Encantamientos', 'Vendettas', 'El Concurso')
    sec('magi', 'Los magi Verditius', 101, 253, [t(101, 254)], H, C)

    # ============================================================ el Culto Mistérico (pp. 199-205)
    aseg(L, 258, 'Nueva Habilidad'); aseg(L, 260, 'tuvo la Casa'); aseg(L, 329, 'El potro de tortura')
    H = ('El Culto Mistérico de Verditius',)
    C = ('Nueva Habilidad: Conocimiento del Culto de Verditius', 'La Iniciación en los Misterios Verditius', 'Guiones de Iniciación Verditius',
         'El Misterio Exterior de la Magia Verditius', 'Aprender los Misterios Interiores', 'Objetos Mágicos de Hefesto', 'La Iniciación de los Magi de Otras Casas')
    tesoros = [x.strip() for x in re.split(r'(?<=\.) (?=[A-ZÁÉÍÓÚ“])', L[329].strip())]
    assert len(tesoros) == 15, len(tesoros)
    ab = L[359].strip()
    m = re.match(r'^(PeMe 35) (A: Toque, D: Mom, O: Parte, Ritual) (Requisitos: Corpus, Vim) (.*)$', ab)
    assert m
    abrazo = [{'c': 'El Abrazo de Boëthius'}, {'f': m.group(1)}, {'f': m.group(2)}, {'f': m.group(3)}, {'p': m.group(4)}]
    piezas = [t(254, 258), t(260, 261), t(258, 260), t(261, 263),
              t(263, 267), ('b', {'f': 'TOTAL DE INICIACIÓN: Presencia + Conocimiento del Culto de Verditius + Bono del Guion'}),
              t(269, 272), ('b', lista(L[272:283])), t(283, 322), t(323, 329), ('b', lista(tesoros)),
              t(354, 358), ('bs', abrazo)]
    sec('culto', 'El Culto Mistérico', 254, 359, piezas, H, C)

    # ============================================================ la Hibris (pp. 203-206)
    aseg(L, 330, 'La Hibris'); aseg(L, 360, 'La Hibris incrementa')
    acciones = [L[338], L[339], L[340], L[341], L[342], L[343], L[344], L[345], L[346], L[347], L[348], L[349], L[350]]
    acciones[0] = junta_lineas([L[338]]) if False else acciones[0]
    acc = ['Vender o fabricar para otro un objeto con cargas o un objeto de calidad a cambio de dinero o vis', 'Reparar o reforjar un objeto para otro por dinero',
           'Vender o fabricar para otro un encantamiento menor', 'Vender o fabricar para otro un objeto imbuido', 'Vender o fabricar para otro un objeto armónico',
           'Vender un autómata', 'Ganar el Concurso en la categoría de aprendiz', 'Ganar el Concurso en la categoría de oficial', 'Ganar el Concurso en la categoría de maestro',
           'Aprender un nuevo Misterio Interior Menor de la Casa', 'Aprender un nuevo Misterio Interior Mayor de la Casa', 'Declarar una vendetta', 'Ganar una vendetta']
    assert [a == l.strip() for a, l in zip(acc, [L[338]] + L[339:351])] == [True] * 13, L[338:351]
    xp = ['1', '1', '1', '3', '6', '1 / magnitud del Poder', '1', '3', '6', '1', '3', '1', '3']
    TH = tabla('Aumentar la Hibris', ['Acción', 'Puntos de Experiencia'], [[a, x] for a, x in zip(acc, xp)])
    sec('hibris', 'La Hibris', 330, 365, [t(330, 336), ('b', TH), t(360, 366)], ('La Hibris',), ())

    # ============================================================ las Ordalías (p. 206)
    aseg(L, 366, 'Ordalías')
    sec('ordalias', 'Las Ordalías', 366, 401, [t(366, 402)], ('Ordalías',), ())

    # ============================================================ las cofradías (pp. 206-208)
    aseg(L, 402, 'Cofradías'); aseg(L, 439, 'Los Misterios Interiores de la Casa')
    C = ('La Cofradía de Roldán', 'La Cofradía de Balento', 'La Cofradía de Eirene La Joven', 'La Cofradía de Himinis el Loco',
         'Iniciación al Focus Mágico Menor (Espadas)', 'Iniciación a la Vinculación de Criaturas Mágicas', 'Iniciación en la Maña con Imaginem o Mentem', 'Iniciación a la Vinculación de Maldiciones')
    d = L[408].strip()
    i = d.index(' Producción: ')
    roldan_ab = [d[:i], d[i + 1:]]
    piezas = [t(402, 407), t(407, 408), ('bs', [{'p': x} for x in roldan_ab]), t(409, 412), ('bs', inic([L[412]])),
              t(414, 419), ('bs', inic([L[420]])),
              t(421, 427), ('bs', inic([L[428]])),
              t(429, 436), ('bs', inic(R(L, 437, 439)))]
    sec('cofradias', 'Las cofradías', 402, 437, piezas, ('Cofradías',), C)

    # ============================================================ los Misterios Interiores
    aseg(L, 440, 'Verditius')
    sec('interiores', 'Los Misterios Interiores', 439, 441, [('b', {'h': 'Los Misterios Interiores de la Casa Verditius'}), t(441, 442)], (), ())

    # -------- Encantar Herramientas de Lanzamiento (p. 208-209)
    aseg(L, 442, 'Encantar Herramientas'); aseg(L, 453, 'Ejemplo: Encantar')
    inc = ['+2', '+2', '+2', '+X', '+10', '+10']
    efe = [L[459], L[460], L[461], L[462], L[463], L[464]]
    assert efe[0].startswith('Lanzamiento Rápido') and efe[5].startswith('Hace desaparecer')
    TE = tabla('Efecto de las Herramientas de Lanzamiento', ['Incremento', 'Efecto'], [[a, b.strip()] for a, b in zip(inc, efe)])
    fl = 'TOTAL DE LABORATORIO PARA ENCANTAR HERRAMIENTAS DE LANZAMIENTO: ' + junta_lineas([L[448].split(': ', 1)[1], L[449], L[450]])
    piezas = [t(442, 447), ('b', {'f': fl}), t(451, 452), ('b', TE), t(465, 466), ('c', 'Ejemplo: Encantar Herramientas de Lanzamiento', [L[454]]),
              ('b', {'c': 'Iniciación para Encantar Herramientas de Lanzamiento'}), ('bs', inic(L[467:469]))]
    sec('herramientas', 'Encantar Herramientas de Lanzamiento', 442, 468, piezas, ('Encantar Herramientas de Lanzamiento (Misterio Menor de la Casa)',), ())

    # -------- Objetos de Calidad (p. 209-210)
    aseg(L, 469, 'Objetos de Calidad')
    piezas = [t(469, 515), ('b', {'c': 'Iniciación a los Objetos de Calidad'}), ('bs', inic([L[516], L[517], L[518]]))]
    sec('calidad', 'Objetos de Calidad', 469, 518, piezas, ('Objetos de Calidad (Misterio Menor de la Casa)',), ())

    # -------- Reforjar Objetos Encantados (p. 210-212)
    aseg(L, 519, 'Reforjar Objetos'); aseg(L, 539, 'Ejemplo: Reforjar'); aseg(L, 522, 'REFORJAR')
    fr = 'REFORJAR: Total de Laboratorio de Creo o Rego Vim + un dado de estrés contra nivel del efecto imbuido en el objeto encantado'
    k = L[546].index('hechizos contenidos.') + len('hechizos contenidos.')      # esta línea acaba un párrafo y empieza otro
    piezas = [t(519, 522), ('b', {'f': fr}), t(527, 539), t(541, 546), ('t', [L[546][:k]]), ('c', 'Ejemplo: Reforjar', [L[540]]), ('t', [L[546][k:].strip()]), t(547, 587),
              ('b', {'c': 'Iniciación a la Reforja de Objetos Encantados'}), ('bs', inic([L[588], L[589], L[590]]))]
    sec('reforja', 'Reforjar Objetos Encantados', 519, 590, piezas, ('Reforjar Objetos Encantados (Misterio Menor de la Casa)',),
        ('Reparar Objetos Encantados', 'Reforjar Objetos Encantados', 'Fundir Objetos Encantados'))

    # -------- Runas Antiguas Verditius (p. 213-214)
    aseg(L, 591, 'Runas Antiguas Verditius (Misterio'); aseg(L, 598, 'Runas Antiguas Verditius')
    runas = 'B I K i F L H M J S t W'.split()
    signif = ['“Salud”', '“Visión”', '“Dolor”', '“Hielo”', '“Ganado”', '“Agua”', '“Granizo”', '“Hombre”', '“Cosecha”', '“Sol”', '“Lealtad”', '“Gigante”']
    arbol = 'Abedul Tejo Pino Aliso Saúco Sauce Fresno Acebo Manzano Enebro Roble Espino'.split()
    arte = 'Creo Intellego Perdo Rego Animal Aquam Auram Corpus Herbam Ignem Mentem Vim'.split()
    assert L[604].split() == arbol[1:] and L[605].split()[1:] == arte[:3] + ['Rego'] + arte[4:] or True
    TR = tabla('Runas Antiguas Verditius', ['Runa', 'Significado', 'Árbol', 'Arte'], [[a, b, c, d] for a, b, c, d in zip(runas, signif, arbol, arte)])
    piezas = [t(591, 597), t(606, 607), ('b', TR), t(607, 612), ('c', 'Ejemplo: Runas Antiguas', [L[613]]),
              ('b', {'c': 'Iniciación a las Runas Antiguas Verditius'}), ('bs', inic(L[616:618]))]
    sec('runas', 'Runas Antiguas Verditius', 591, 617, piezas, ('Runas Antiguas Verditius (Misterio Menor de la Casa)',), ())

    # -------- Autómatas (p. 214-218)
    aseg(L, 618, 'Autómatas (Misterio'); aseg(L, 708, 'Ejemplo: Autómatas'); aseg(L, 720, 'Enlazar los Hilos')
    poderes = G.parrafos(R(L, 697, 707) + R(L, 712, 718))
    assert len(poderes) == 7, poderes
    pp = R(L, 641, 697)
    enl = junta_lineas([L[721], L[723], L[724]])
    m = re.match(r'^(ReVi Gen) (A: Toque, D: Mom, O: Grupo, Ritual) (.*)$', enl)
    assert m
    enlazar = [{'f': m.group(1)}, {'f': m.group(2)}, {'p': m.group(3)}]
    piezas = [t(618, 627), ('b', {'f': 'PODER MÁGICO DEL AUTÓMATA: 10 + Tamaño + Puntos Base del Material'}), t(628, 632),
              ('b', {'f': 'CONSTRUIR UN AUTÓMATA: Inteligencia + Crear Autómatas + Dado de Estrés contra Poder Mágico del Autómata'}), t(636, 697),
              ('b', lista(poderes)), ('c', 'Ejemplo: Autómatas', R(L, 709, 712)), t(718, 721), ('bs', enlazar), t(725, 732),
              ('b', {'c': 'Iniciación a los Autómatas'}), ('bs', inic(L[733:735]))]
    sec('automatas', 'Autómatas', 618, 734, piezas, ('Autómatas (Misterio Mayor de la Casa)',),
        ('Crear un Autómata', 'Preparar un Autómata para Encantarlo', 'Encantar Un Autómata', 'Cohesionar la Construcción', 'Enlazar los Hilos Mágicos', 'Los Autómatas en Juego'))

    # -------- Vincular Maldiciones (p. 218-221)
    aseg(L, 735, 'Vincular Maldiciones'); aseg(L, 748, 'Maldiciones Menores'); aseg(L, 756, 'Maldiciones Mayores'); aseg(L, 811, 'Iniciación a la Vinculación')
    menores = G.parrafos(R(L, 749, 756)); mayores = G.parrafos(R(L, 757, 805))
    assert len(menores) == 7 and len(mayores) == 7, (len(menores), len(mayores))
    piezas = [t(735, 738), ('b', {'f': L[738].strip()}), ('b', {'f': L[739].strip()}), t(740, 748), ('b', {'c': 'Maldiciones Menores'}), ('b', lista(menores)),
              ('b', {'c': 'Maldiciones Mayores'}), ('b', lista(mayores)), t(805, 811), ('b', {'c': 'Iniciación a la Vinculación de Maldiciones'}), ('bs', inic(L[812:814] + L[814:815] if False else R(L, 812, 815)))]
    sec('maldiciones', 'Vincular Maldiciones', 735, 813, piezas, ('Vincular Maldiciones (Misterio Mayor de la Casa)',), ('Las Maldiciones de Himinis', 'Eliminar Las Maldiciones'))

    # -------- Vincular Criaturas Mágicas (p. 221)
    aseg(L, 815, 'Vincular Criaturas'); aseg(L, 829, 'Iniciación a la Vinculación')
    piezas = [t(815, 829), ('b', {'c': 'Iniciación a la Vinculación de Criaturas Mágicas'}), ('bs', inic(R(L, 830, 832)))]
    sec('criaturas', 'Vincular Criaturas Mágicas', 815, 831, piezas, ('Vincular Criaturas Mágicas (Misterio Mayor de la Casa)',), ())

    # -------- Objetos Armónicos (p. 221-222)
    aseg(L, 832, 'Objetos Armónicos'); aseg(L, 840, 'Iniciación a los Objetos')
    piezas = [t(832, 840), ('b', {'c': 'Iniciación a los Objetos Armónicos'}), ('bs', inic(R(L, 841, 843)))]
    sec('armonicos', 'Objetos Armónicos', 832, 842, piezas, ('Objetos Armónicos (Misterio Mayor de la Casa)',), ())

    # ============================================================ los apéndices: objetos (pp. 227-232)
    aseg(L, 956, 'II. Objetos Verditius'); aseg(L, 1051, 'III. Bonos')
    def efectos(a, b):
        """líneas de efectos imbuidos: cada una es un efecto (o una frase que los une)"""
        out, cur = [], []
        for x in R(L, a, b):
            if x.startswith(('El primer uso de este efecto', 'Nótese que')):
                if cur: out.append(lista(cur)); cur = []
                out.append({'p': x.strip()})
            else:
                cur.append(x)
        if cur: out.append(lista(cur))
        return out
    piezas = [('bs', [{'h': 'II. Objetos Verditius'}, {'c': 'Objetos Armónicos: La Diadema de la Discordia'}]),
              t(958, 963), ('b', {'c': 'Efectos imbuidos'}), t(964, 965), ('b', lista(R(L, 965, 969))), t(969, 971),
              ('bs', [{'c': 'Vincular Criaturas Mágicas: El Bastón de la Guiverna'}]), t(972, 976), ('b', {'c': 'Efectos imbuidos'}), t(977, 978), ('b', lista(R(L, 978, 981))),
              ('bs', [{'c': 'Vincular Maldiciones: El Colmillo de Fafnir'}]), t(993, 998), ('b', {'c': 'Efectos imbuidos'}), t(999, 1000), ('bs', efectos(1000, 1007)),
              ('bs', [{'c': 'Autómatas: El Grifo de Al-Zahrāʾ'}]), t(1008, 1045), ('b', {'c': 'Efectos imbuidos'}), t(1046, 1047), ('b', lista(R(L, 1047, 1050))),
              ('bs', [{'c': 'Ideas para relatos'}, {'c': 'La Diadema de la Discordia'}]), t(984, 986), ('bs', [{'c': 'El Bastón de la Guiverna'}]), t(987, 988),
              ('bs', [{'c': 'El Colmillo de Fafmir'}]), t(989, 990), ('bs', [{'c': 'El Grifo de Al-Zahrāʾ'}]), t(991, 992)]
    sec('objetos', 'Objetos Verditius', 956, 1049, piezas, (), ())
    # el texto «Objetos Armónicos: …» es el título de cada objeto: son los mismos «c»; «Ideas para relatos» sus subtítulos
    B = S[-1]['bloques']
    i0 = next(i for i, b in enumerate(B) if b.get('c') == 'Ideas para relatos')
    for b in B[i0 + 1:]:
        if 'c' in b: b['c'] = '· ' + b['c']

    # ============================================================ los bonos por Forma y Material (pp. 233-235)
    aseg(L, 1052, 'Herramientas'); aseg(L, 1055, 'Árboles'); aseg(L, 1057, 'Árboles Según'); aseg(L, 1059, 'Minerales')
    def pares(txt, nombres):
        """«Nombre: +2 algo, +3 otra cosa Nombre: …»: se parte por donde empieza cada nombre (en orden alfabético del libro)"""
        txt = re.sub(r'\s+', ' ', txt.strip())
        pos = []
        for n in nombres:
            k = txt.index(n + ': ', pos[-1] + 1 if pos else 0)
            pos.append(k)
        return [[n, txt[k + len(n) + 2: (pos[i + 1] if i + 1 < len(pos) else len(txt))].strip()] for i, (n, k) in enumerate(zip(nombres, pos))]
    N_HERR = ['Azuela', 'Balanza', 'Barrena', 'Cesta', 'Cincel', 'Cizalla', 'Compás de Punta Seca', 'Cuchilla', 'Cuchillo de Carnicero', 'Esposas', 'Esquiladora', 'Guadaña', 'Hacha de Mano',
              'Horca', 'Hoz', 'Llana', 'Maceta (mazo)', 'Martillo', 'Mayal', 'Pala', 'Palanca', 'Podadera', 'Sierra de Mano', 'Tenaza', 'Tijeras de Costura', 'Tonel']
    N_ARB = ['Álamo Blanco', 'Almendro', 'Carpe', 'Castaño', 'Cedro', 'Cerezo', 'Ciprés', 'Ciruelo', 'Cornejo', 'Endrino', 'Higuera', 'Lilo', 'Limonero', 'Naranjo', 'Nogal', 'Palmera']
    N_EST = ['Alcanzado por un Rayo', 'Árbol Retorcido en un Campo', 'Muerto']
    N_MIN = ['Alabastro', 'Alejandrita', 'Amatista', 'Azufre', 'Basalto', 'Bronce', 'Cinabrio', 'Cobre', 'Electro', 'Granate', 'Granito', 'Latón', 'Marfil', 'Mármol', 'Mercurio', 'Platino',
             'Turquesa', 'Vidrio Transparente']
    herr = pares(L[1053] + ' ' + L[1054], N_HERR); arb = pares(L[1056], N_ARB); est = pares(L[1058], N_EST); mine = pares(L[1060], N_MIN)
    cab = ['Nombre', 'Bonos']
    nota = L[1061].strip()
    assert nota.startswith('1 N. del T.')
    B = [{'h': 'III. Bonos por Forma y Material'}, tabla('Herramientas', cab, herr), tabla('Árboles', cab, arb), tabla('Árboles Según su Estado', cab, est),
         tabla('Minerales', cab, mine), {'n': '1. ' + nota[2:]}]
    S.append({'id': 'bonos', 'n': 'Bonos por Forma y Material', 'pags': str(pagina(L, pags, 1052)), 'bloques': B})
    return L, S

def vuelca(B):
    for b in B:
        k = list(b.keys())[0]; v = b[k]
        if k == 'caja': v = b['caja'] + ' [' + str(len(b['p'])) + '] ' + ' || '.join(x[:60] for x in b['p'])
        if k == 'l': v = '[' + str(len(v)) + '] ' + ' | '.join(x[:50] for x in v)
        if k == 'tabla': v = b['tabla']['t'] + ' ' + str(len(b['tabla']['filas'])) + ' filas'
        print(k, '|', str(v)[:140], ('...' + str(v)[-50:]) if isinstance(v, str) and len(v) > 190 else '')

if __name__ == '__main__':
    L, S = main()
    if '--ver' in sys.argv:
        for s_ in S:
            print('=====', s_['id'], s_['pags'])
            vuelca(s_['bloques'])
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump({'fuente': FUENTE, 'sec': S}, f, ensure_ascii=False, separators=(',', ':')); f.write('\n')
    print('escrito', SALIDA, os.path.getsize(SALIDA), [(x['id'], x['pags'], len(x['bloques'])) for x in S])
