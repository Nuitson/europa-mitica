"""Los Misterios: el capítulo I de «Casas de Hermes: Cultos Mistéricos» (pp. 6-28) para la página «Los Misterios» de Ayudas de juego
(js/app/saga/misterios.js): data/misterios.json.

  python -X utf8 herramientas/misterios_cultos.py [--ver]

Lee libros/es/hoh-mc.pdf con pdftotext (orden de lectura), páginas 7 a 29 del PDF (la impresa es una menos). La primera página del capítulo
tiene el texto mezclado con un texto de relleno del maquetador (letras sueltas): esa página (La Mecánica de la Iniciación) está reconstruida
a mano, párrafo a párrafo, de lo que se lee en el PDF; el resto sale del texto. Las tablas del PDF (columnas sueltas) se rehacen aquí
según la disposición de la página. El PDF deja párrafos a medias entre páginas y columnas: un renglón que empieza en minúscula sigue
al párrafo anterior, y las notas al pie van detrás del párrafo que las llama.
Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-mc.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'misterios.json')
FUENTE = '«Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)'

H = {'Nuevas Virtudes Mistéricas', 'Adivinación (Mayor, Sobrenatural)', 'Ascenso al Salón de los Héroes (Mayor, Hermética)', 'Inscribir el Alma (Menor, Hermética)',
     'Magia de Invocación (Mayor, Hermética)', 'Magia Onírica (Menor, Hermética)', 'Magia Planetaria (Menor, Hermética)', 'Magia Potenciada (Menor o Mayor, Hermética)',
     'Synthemata', 'Magia Synthemata (Mayor, Sobrenatural)', 'Nombres de Poder (Menor, Hermética)', 'Numerología Hermética (Menor, Hermética)',
     'Oniromancia Hermética (Mayor, Sobrenatural)', 'Synthemata Hermética (Menor, Hermética)', 'Teúrgia Hermética (Menor, Hermética)'}
C = {'La Adivinación Hermética', 'Los Métodos de la Adivinación', 'Limitaciones', 'El Factor de Dificultad', 'Penetración', 'La Adivinación en la Práctica', 'Adivinación Informal',
     'Adivinación Ceremonial', 'Bonificaciones para la Adivinación', 'Encantar el Objeto Adivinatorio', 'La Forma en Ascenso del Jerarca', 'La Transformación del Jerarca en Ascenso',
     'El Proceso de Transformación Acumulativo', 'Ascenso', 'El Magus Demónico', 'Aprender y Mejorar Siendo un Espíritu Demónico', 'Efectos Imbuidos y Sintonizaciones', 'Amalgamar',
     'La Conexión del Talismán', 'El Viaje Espiritual Onírico', 'El Viajero Onírico', 'Nuevas Guías para Hechizos', 'Hechizos Oníricos', 'Nueva Duración: Sueño', 'Nuevo Objetivo: Sueño',
     'La Magia en el Mundo de los Sueños', 'El Soñador Lúcido', 'La Senda Hacia Lemnos', 'La Calzada Hacia Lemnos', 'El Tiempo y el Viaje', 'Encuentros en el Sueño',
     'El Soñador al Mando (Sueño Lúcido)', 'El Tiempo y la Experiencia en el Sueño', 'Pifiar Hechizos en el Sueño', 'La Fatiga y las Heridas', 'Envejecer en el Sueño',
     'Distracciones en la Magia Planetaria', 'Textos de Laboratorio y Magia Planetaria', 'Ejemplo de Hechizo Potenciado', 'Descripción', 'Hechizos Potenciados',
     'Magia Potenciada y Hechizos Potenciados', 'Diseñar la Biblioteca de la Alianza', 'Intuir la Synthemata', 'Muto Vim', 'La Synthemata del Señor de los Efugios (Nombre del Espíritu)',
     'Investigar la Synthemata', 'La Magia de Invocación y los Nombres de Poder', 'Nombre de Poder (X)', 'Libros de Numerología', 'Memorismos', 'Interpretación Adivinatoria',
     'Interpretación Simbólica', 'Evocar los Sueños', 'La Synthemata de (Nombre del Demon)', 'La Synthemata Pertinaz de (Nombre del Demon)', 'Grimorios', 'Revelar la Synthemata',
     'Inventar Hechizos Teúrgicos en el Laboratorio', 'Invocar al Espíritu de (Hechizo)', 'Invocar al Espíritu de (Te-Fo)', 'Invocar el Pacto de (Demon)'}
FORM = ('Dado de Estrés +', 'Dado de estrés +', 'Total de Adivinación +', 'Bonificación Mágica =', 'Total de Puntos Necesarios =', 'Puntos de Transformación Acumulados =',
        'Puntos Demónicos =', 'Potencia =', 'Bono Por La Potencia', 'Para Detectar a los Viajeros:', 'Para Remodelar el Sueño:', 'Magnitud de la Remodelación',
        'Total de Laboratorio =', 'Puntos de Hechizo Acumulados =', 'Nombre Oculto (Típico) =', 'Técnica + Forma + Inteligencia', 'TOTAL DE LABORATORIO', 'NIVEL MÁXIMO',
        'PUNTUACIÓN DE LANZAMIENTO', 'TOTAL DE LANZAMIENTO', 'TOTAL DE PENETRACIÓN')
# renglones de una fórmula que el PDF parte: índice -> los que se le pegan
PEGA = {291: [292], 293: [294], 499: [500], 568: [569], 574: [575, 576], 577: [578], 640: [641], 644: [645], 669: [670]}
REEMPLAZA = {573: 'NIVEL MÁXIMO DEL MEMORISMO: Total de Laboratorio de Memorismo / 5', 579: 'TOTAL DE PENETRACIÓN: Total de Lanzamiento – Nivel del Memorismo + Bono de Penetración',
             567: None, 574: 'PUNTUACIÓN DE LANZAMIENTO DEL MEMORISMO: ', 577: 'TOTAL DE LANZAMIENTO DEL MEMORISMO: '}
# párrafos que el PDF deja en renglones sueltos (columna estrecha): rangos que se unen en un párrafo
RANGOS = [(412, 418), (528, 540), (541, 545), (590, 598), (599, 612), (693, 694), (695, 697), (698, 713), (714, 729), (730, 732)]
# hechizos: «nombre de la estadística» al principio del renglón, el resto es texto
STATS = ['In(Formas) General Penetración +0, usos diarios: según sea encantado A: Toque, D: Momentáneo, O: Individuo', '(Técnica)(Forma) Gen A: Personal, D: Solar (Especial), O: Individuo, Ritual Mistérico',
         'CrVi Gen A: Voz, D: Diámetro, O: Individuo, Ritual Mistérico (Ordalía)', 'Mu(In)Me 20 A: Personal, D: Sueño, O: Sueño, Mistérico', 'Mu(In)Me 30 A: Toque, D: Sueño, O: Sueño, Mistérico',
         'Mu(In)Me 40 A: Toque, D: Sueño, O: Sueño, Mistérico', 'MuVi Gen A: Personal, D: Diámetro, O: Individuo', 'MuVi Gen A: Especial (Personal), D: Especial, O: Especial (Individuo)',
         'MuVi Gen A: Personal, D: Momentánea, O: Individuo, Mistérico', 'MuVi Gen A: Personal, D: Diámetro, O: Individuo, Mistérico',
         '(Técnica)(Forma) Gen A: Conexión Arcana, D: Momentáneo, O: Individuo, Mistérico']

STATS.sort(key=len, reverse=True)
FORZADA = {285, 587}   # renglones que empiezan en mayúscula pero siguen el párrafo anterior

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '7', '-l', '29', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    L = [l.rstrip() for l in t.replace('\x0c', '\n=====\n').split('\n')]
    return [l for l in L if l.strip()]

def une(a, b):
    """une dos renglones de un mismo párrafo (con guion de fin de renglón si lo hay)"""
    a, b = a.rstrip(), b.strip()
    if re.search(r'[a-záéíóúñ]-$', a) and b[:1].islower(): return a[:-1] + b
    return a + ' ' + b

def limpia(l):
    return re.sub(r'\s+', ' ', l.replace('INTRODUCCIÓN', '')).strip()

def segmento(L, a, b, extra_h=()):
    extra_h = set(extra_h)
    """de los renglones a..b saca los bloques (títulos, fórmulas, hechizos y párrafos)"""
    B, notas, i, ult = [], [], a, None
    def pon(blk):
        nonlocal ult
        B.append(blk)
        if 'p' in blk and isinstance(blk['p'], str): ult = len(B) - 1
    while i <= b:
        l = limpia(L[i])
        if l == '=====' or re.fullmatch(r'\d{1,2}', l) or not l: i += 1; continue
        if i in RANGOS_I:
            j = RANGOS_I[i]
            t = ''
            for k in range(i, j + 1):
                x = limpia(L[k])
                if x: t = une(t, x) if t else x
            pon({'p': t}); i = j + 1; continue
        if i in REEMPLAZA and REEMPLAZA[i] is None: i += 1; continue
        txt = REEMPLAZA.get(i, l)
        if i in PEGA:
            for k in PEGA[i]: txt = une(txt, limpia(L[k]))
        if i in {k for v in PEGA.values() for k in v}: i += 1; continue
        if i == 622: pon({'f': l[:-6].rstrip() + ' contra ' + limpia(L[623])}); i += 2; continue
        if txt in H: pon({'h': txt}); i += 1; continue
        if txt in C or txt in extra_h: pon({'c': txt}); i += 1; continue
        if txt.startswith(FORM) or (i in REEMPLAZA):
            j = i + 1 + len(PEGA.get(i, []))
            if j <= b and limpia(L[j]).lower() == 'contra':
                pon({'f': txt + ' contra ' + limpia(L[j + 1])}); i = j + 2; continue
            pon({'f': txt}); i = j; continue
        st = next((s for s in STATS if txt.startswith(s)), None)
        if st:
            pon({'f': st}); resto = txt[len(st):].strip()
            if resto: pon({'p': resto})
            i += 1; continue
        m = re.match(r'^(\*|\d) N\. del T\.', txt)
        if m: notas.append((ult, {'n': (txt if m.group(1) != '*' else txt)})); i += 1; continue
        if ult is not None and (txt[:1].islower() or txt[:1] == ')' or i in FORZADA or (txt[:1] == '(' and B[ult]['p'][-1] not in '.:;?!”)»')):
            B[ult]['p'] = une(B[ult]['p'], txt); i += 1; continue
        pon({'p': txt}); i += 1
    for u, n in sorted(notas, key=lambda x: -x[0] if x[0] is not None else 0):
        B.insert((u if u is not None else len(B) - 1) + 1, n)
    return B

RANGOS_I = {a: b for a, b in RANGOS}

def lista_de(p, inicios):
    pos = [p.index(s) for s in inicios]
    assert pos == sorted(pos), inicios
    return [p[a:b].strip() for a, b in zip(pos, pos[1:] + [len(p)])]

def trocea(p, patron):
    """un párrafo que el PDF aplana (una lista): se parte por donde empieza cada elemento"""
    return [x.strip() for x in re.split(patron, p) if x.strip()]

def tabla(t, cab, filas, nota=None):
    return {'tabla': {'t': t, 'cab': cab, 'filas': filas, 'nota': nota}}

def busca(B, ini):
    return next(k for k, b in enumerate(B) if str(b.get('p', b.get('f', b.get('c', '')))).startswith(ini))

METODOS = ['Aeromancia', 'Alectomancia', 'Aleuromancia', 'Alfitomancia', 'Alomancia', 'Apantomancia', 'Aruspicina', 'Astragalomancia', 'Astrología', 'Axinomancia', 'Bellomancia',
           'Botanomancia', 'Capnomancia', 'Causinomancia', 'Cefalomancia', 'Ceromancia', 'Cleidomancia', 'Cleromancia', 'Cristalomancia', 'Escapulomancia', 'Filorodomancia',
           'Geomancia*', 'Hidromancia', 'Hippomancia', 'Lecanomancia', 'Miomancia', 'Numerología', 'Ofiomancia', 'Oniromancia', 'Onomancia', 'Oomancia', 'Piromancia', 'Rabdomancia', 'Vaticinio']
DESCR = [('Patrones en el aire', 'salud de los nobles +3, clima +5'), ('Comportamiento de los gallos cuando comen', 'Corpus +2, Mentem +3'),
         ('Quemado o cocción de la harina', 'Herbam +2, cultivos +5'), ('Comer pan de centeno', 'culpabilidad o inocencia +5'), ('Patrones de la sal tras ser arrojada', 'Aquam +1, Terram +2, clima +3'),
         ('Encuentro casual con animales', 'lugares y edificaciones +3'), ('Entrañas de los animales sacrificados', 'Animal +4, enfermedades +5'), ('Tirar los huesos', 'fantasmas +3, Corpus +4'),
         ('(Requiere Magia Planetaria, página 18)', '+5 + bonificación del Horóscopo del Laboratorio'), ('Mantener en equilibrio un hacha pequeña', 'buscar tesoros +3, detectar ladrones +5'),
         ('Disparar flechas al aire', 'Auram +1, batallas +3'), ('Quemar palos tallados con preguntas', 'Herbam +5'), ('El humo de la quema de las amapolas', 'Imaginem +2, sueños +2, enfermedades mentales +3'),
         ('Comportamiento de los objetos que se echan al fuego', 'Ignem +2, maldiciones y coacciones +3'), ('Cortar la cabeza de una cabra o un burro', 'Animal +5, viajar +5'),
         ('Patrones que deja la cera al gotear sobre el agua', 'matrimonio +1, felicidad +3'), ('Colgar como un péndulo una llave desde una Biblia', 'pecados +3, mentiras +5'),
         ('Tirar los dados o las habas', 'tribunales de justicia +2, negocios +3, dinero +5'), ('Contemplar la superficie de un cristal', 'amigos +1, enemigos +2, Vim +3'),
         ('Asado de las escápulas', 'cultivos +2, rebaños +5'), ('Pétalos de rosa', 'amor +3, deseo +5'), ('Patrones en la tierra', 'reinos +2, Terram +5'), ('Observación del agua', 'sentencias (judiciales) +3, Aquam +5'),
         ('Comportamiento de los caballos', 'nobleza +3, guerra +4'), ('Mediante cuencos rellenos de fluidos', 'espíritus +3, fantasmas +5'), ('Comportamiento de ratones y ratas', 'batallas +2, desastres +5'),
         ('(Requiere Numerología Hermética, página 22)', 'bonificación del Libro de Numerología'), ('Comportamiento de las serpientes', 'espíritus +3, ciencias +4'),
         ('(ver Oniromancia Hermética, página 23)', '+5'), ('Comparación de nombres', 'Mentem +2, Corpus +3, resolución de conflictos +5'), ('Quema o cocción de huevos', 'juventud +4, hijos +5'),
         ('Observación de las llamas', 'Ignem +5'), ('Mediante el uso de varillas de adivinación', 'objetos ocultos +4, cosas bajo tierra +5'), ('Observar superficies reflectantes', 'clarividencia +5')]
assert len(METODOS) == len(DESCR) == 34
T_METODOS = tabla('Los Métodos de la Adivinación', ['Método', 'Descripción', 'Usos más frecuentes'], [[m, d[0], d[1]] for m, d in zip(METODOS, DESCR)])
PLANETAS = ['El Sol', 'La Luna', 'Mercurio', 'Venus', 'Marte', 'Júpiter', 'Saturno']

def inicio(L):
    """La Mecánica de la Iniciación (p. 6), reconstruida a mano de lo que se lee en el PDF, y p. 7"""
    B = [{'h': 'La Mecánica de la Iniciación'},
         {'p': 'Todos los Misterios Exotéricos (es decir, las Casas Mistéricas) se rigen por Conocimientos de (Casa) independientes. De esta forma, existe un Conocimiento de la Casa Bjornaer, un Conocimiento de la Casa Criamon, un Conocimiento de la Casa Merinita y un Conocimiento del Culto de Verditius. Los Iniciados que no han sido instruidos por un miembro de la Casa deben tener al menos una puntuación de uno en Conocimiento de (Casa). Para cualquier Iniciado, el Mistagogo (aquel que dirige la Iniciación), también debe poseer esa misma Habilidad, aunque por lo general debe tener una puntuación mayor si quiere tener éxito en la Iniciación. Para conceder al Iniciado una nueva Virtud Mistérica el Mistagogo genera un Total de Iniciación, que es lo que determina el éxito o fracaso de la Iniciación:'},
         {'f': 'Total de Iniciación: Presencia + Conocimiento de (Casa) + Bono del Guion'},
         {'p': limpia(L[99]) + ' ' + limpia(L[103])},
         tabla('Nivel Objetivo de Iniciación (Virtud conocida por el Mistagogo)', ['Para Iniciar en…', 'Nivel Objetivo'], [['una Virtud Menor Conocida por el Mistagogo', '15'], ['una Virtud Mayor Conocida por el Mistagogo', '21']]),
         {'p': limpia(L[111])},
         tabla('Nivel Objetivo de Iniciación (Virtud desconocida para el Mistagogo)', ['Para Iniciar en…', 'Nivel Objetivo'], [['una Virtud Menor Desconocida', '18'], ['una Virtud Mayor Desconocida', '30']]),
         {'p': 'Además, si el Iniciado se ha sometido a una Ordalía (ganando un Defecto, perdiendo una Virtud o incrementando un Defecto de Menor a Mayor) durante una Iniciación previa, reduce el Nivel Objetivo de la siguiente forma:'},
         tabla('Reducción del Nivel Objetivo tras una Ordalía', ['Iniciación', 'Ordalía Menor', 'Ordalía Media', 'Ordalía Mayor'],
               [['Primera Iniciación tras una Ordalía', 'resta 3', 'resta 6', 'resta 9'], ['Segunda Iniciación tras una Ordalía', 'resta 2', 'resta 4', 'resta 6'], ['Tercera Iniciación tras una Ordalía', 'resta 1', 'resta 2', 'resta 3']]),
         {'p': limpia(L[104])},
         {'p': une(une(une(limpia(L[105]), limpia(L[107])), limpia(L[108])), limpia(L[110]))},
         {'c': 'El Guion de Iniciación'},
         {'p': une(limpia(L[113]), limpia(L[118]))}]
    B += segmento(L, 119, 128, ('Variar el Guion', 'La Creación de Personajes y los Misterios'))
    B += [{'p': une(limpia(L[129]), limpia(L[147]))}, {'p': limpia(L[148])}, {'c': 'Ejemplos de Bonificaciones en un Guion de Iniciación'}, {'p': limpia(L[131])}]
    B.append(tabla('Ejemplos de Bonificaciones en un Guion de Iniciación', ['El Iniciado…', 'Bono'], [
        ['tiene que estar en un lugar y en un momento dado durante la Iniciación', '+3'], ['tiene que completar una Búsqueda específica', '+3'],
        ['Sacrifica su tiempo sirviendo a otro en el culto (este bono solo se puede aplicar una vez por Iniciación)', '+1'],
        ['Sacrifica bienes materiales o riquezas (esto supone una pérdida real de los bienes personales del personaje)', '+1'],
        ['Sacrifica algo de gran valor simbólico (su familiar, su talismán o un poderoso objeto imbuido)', '+3 a +6'],
        ['se somete a una Ordalía que le inflige un Defecto Menor o le quita una Virtud Menor', '+3'], ['se somete a una Ordalía que hace que un Defecto pase de Menor a Mayor', '+6'],
        ['se somete a una Ordalía que le inflige un Defecto Mayor o le quita una Virtud Mayor', '+9']]))
    return B

ETIQ = r'(?<=[.”)]) (?=[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ ]{3,}: )'

def etiquetas(B, ini):
    """un párrafo que el PDF aplana en «ETIQUETA: texto ETIQUETA: texto»: queda una introducción y una lista"""
    k = busca(B, ini)
    t = B[k]['p']
    # la introducción llega hasta la primera etiqueta
    m = re.search(r'(?:(?<=[.”)])|(?<=:)|^) ?([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ ]{3,}: )', t)
    pri = m.start(1)
    intro, resto = t[:pri].strip(), t[pri:]
    items = re.split(ETIQ, resto)
    nuevos = ([{'p': intro}] if intro else []) + [{'l': items}]
    B[k:k + 1] = nuevos

def caja(B, titulo, desde, n, tit_es_bloque=True):
    """convierte n bloques (desde el que empieza por «desde») en un recuadro con título"""
    k = busca(B, desde)
    piezas = []
    for b in B[k + (1 if tit_es_bloque else 0):k + n + (1 if tit_es_bloque else 0)]:
        piezas.append(b.get('p') or b.get('f'))
    B[k:k + n + (1 if tit_es_bloque else 0)] = [{'caja': titulo, 'p': piezas}]

def main():
    L = leer()
    L[467] = une(L[467], L[470]); L[470] = ''
    S = []
    # --- la Iniciación (pp. 6-7): la p. 6 se rehace a mano; el resto sale del texto
    S.append(('iniciacion', 'La Mecánica de la Iniciación', '6-7', inicio(L)))
    # --- Adivinación (pp. 8-10)
    B = segmento(L, 151, 182) + segmento(L, 255, 273)
    k = next(j for j, b in enumerate(B) if b.get('c') == 'Limitaciones')
    B.insert(k, T_METODOS)
    B.insert(k + 1, {'n': limpia(L[252])})
    etiquetas(B, 'BONIFICACIÓN CEREMONIAL')
    kk = next(j for j, b in enumerate(B) if b.get('c') == 'Encantar el Objeto Adivinatorio')
    B[kk:kk + 5] = [{'caja': 'Encantar el Objeto Adivinatorio', 'p': [B[kk + 1]['f'], B[kk + 2]['p'], B[kk + 3]['f'], B[kk + 4]['p']]}]
    S.append(('adivinacion', 'Adivinación', '8-10', B))
    # --- Ascenso al Salón de los Héroes (pp. 10-12)
    B = segmento(L, 274, 316)
    etiquetas(B, 'ESTUDIO:')
    S.append(('ascenso', 'Ascenso al Salón de los Héroes', '10-12', B))
    S.append(('alma', 'Inscribir el Alma y Magia de Invocación', '13', segmento(L, 317, 335)))
    # --- Magia Onírica (pp. 13-18)
    B = segmento(L, 336, 439)
    k = busca(B, 'MUTO MENTEM')
    t = B[k]['p'][len('MUTO MENTEM (MAGIA ONÍRICA, MISTERIO)'):].strip()
    ini, resto = t.split(' Nivel 15:', 1)
    niv = re.split(r'(?<=\.) (?=Nivel \d+:)', 'Nivel 15:' + resto)
    fin = niv[-1].index(' Por cada magnitud')
    niv[-1], cola = niv[-1][:fin], niv[-1][fin:].strip()
    B[k:k + 1] = [{'f': 'MUTO MENTEM (MAGIA ONÍRICA, MISTERIO)'}, {'p': ini}, {'l': niv}, {'p': cola}]
    etiquetas(B, 'Los viajeros espirituales descubren')
    k = busca(B, '+3 si el soñador es un magus')
    it = trocea(B[k]['p'] + ' ' + B[k + 1]['p'], r'(?<=\.) (?=\+)')
    B[k:k + 2] = [{'l': it}]
    k = busca(B, 'Si el soñador no logra ser consciente')
    B[k] = {'caja': '', 'p': [B[k]['p']]}
    S.append(('onirica', 'Magia Onírica', '13-18', B))
    # --- Magia Planetaria (pp. 18-19)
    B = segmento(L, 440, 451) + [tabla('Esferas de influencia de los planetas', ['Planeta', 'Esfera de influencia'], [[n, limpia(L[455 + i])] for i, n in enumerate(PLANETAS)])] + segmento(L, 462, 465)
    S.append(('planetaria', 'Magia Planetaria', '18-19', B))
    B = segmento(L, 466, 491)
    k = busca(B, 'Una varita ofrece')
    B[k - 1:k + 1] = [{'caja': 'Ejemplo de Hechizo Potenciado', 'p': [B[k]['p']]}]
    S.append(('potenciada', 'Magia Potenciada', '19-20', B))
    S.append(('synthemata', 'Synthemata y Magia Synthemata', '20-21', segmento(L, 492, 522)))
    B = segmento(L, 523, 552)
    k = busca(B, 'La Teúrgia Hermética y los Nombres de Poder')
    B[k:k + 3] = [{'caja': B[k]['p'], 'p': [B[k + 1]['p'], B[k + 2]['p']]}]
    S.append(('nombres', 'Nombres de Poder', '21-22', B))
    S.append(('numerologia', 'Numerología Hermética', '22-23', segmento(L, 553, 584)))
    S.append(('oniromancia', 'Oniromancia Hermética', '23-24', segmento(L, 585, 624)))
    S.append(('synthemata-h', 'Synthemata Hermética', '24-25', segmento(L, 625, 659)))
    B = segmento(L, 660, 735)
    k = busca(B, 'ReVi Gen')
    B[k:k + 2] = [{'f': B[k]['p'] + ' ' + B[k + 1]['p']}]
    k = busca(B, 'No puede crear su propio')
    B[k] = {'l': trocea(B[k]['p'], r'(?<=\)\.) (?=Para acumular)')}
    S.append(('teurgia', 'Teúrgia Hermética', '25-27', B))
    return L, S

def vuelca(B):
    for b in B:
        k = list(b.keys())[0]; v = b[k]
        if k == 'tabla': v = v['t'] + ' [' + str(len(v['filas'])) + ' filas]'
        print(k, '|', str(v)[:100], ('...' + str(v)[-45:]) if isinstance(v, str) and len(v) > 150 else '')

if __name__ == '__main__':
    L, S = main()
    if '--ver' in sys.argv:
        for s_ in S:
            print('=====', s_[0]); vuelca(s_[3])
    sec = [{'id': i, 'n': n, 'pags': pg, 'bloques': B} for i, n, pg, B in S]
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump({'fuente': FUENTE, 'sec': sec}, f, ensure_ascii=False, separators=(',', ':')); f.write('\n')
    print('escrito', SALIDA, os.path.getsize(SALIDA), [(x['id'], len(x['bloques'])) for x in sec])
