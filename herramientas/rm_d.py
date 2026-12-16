"""«El Reino del Poder Mágico», cap. V «Animales Mágicos» (impreso pp. 69-101, PDF 70-102): data/rm-d.json.

  python -X utf8 herramientas/rm_d.py [--lista]

Lee libros/es/rop-m.pdf con pdftotext -raw (el orden de lectura limpio; el normal mezcla el texto de relleno), página a página. Las fichas
de criaturas (estadísticas) no se repiten: están en el Bestiario (reino mágico). Se toma el texto narrativo y de reglas del capítulo:
creación de Bestias de Virtud, los párrafos de cada bestia y sus relatos, Criaturas de los Bestiarios, las Aves de Nefelococigia, los
gatos mágicos, los dragones, los animales transformados y el adiestramiento. El texto es el del libro, con sus erratas.
Texto de «Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, statistics, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'rop-m.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'rm-d.json')
FUENTE = '«Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)'
TERMINA = ('.', ':', '!', '?', '»', '”', '…', ';', ')')

def pagina(n):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-raw', '-f', str(n), '-l', str(n), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.strip() for l in t.replace('\x0c', '').split('\n') if l.strip()]

def lineas():
    out = []
    for n in range(70, 103):
        L = pagina(n)
        L = [l for l in L if not re.fullmatch(r'\d{2,3}', l)]
        out += [(n, l) for l in L]
    return out

def parrafos(LL):
    """une las líneas en párrafos: se corta si la línea acaba en signo de fin y es más corta que una línea llena de su página"""
    from collections import defaultdict
    anchos = defaultdict(list)
    for n, l in LL: anchos[n].append(len(l))
    W = {n: sorted(v)[int(len(v) * .85)] for n, v in anchos.items()}
    P, cur = [], ''
    for n, l in LL:
        if cur:
            cur = cur[:-1] + l if cur.endswith('-') and not cur.endswith(' -') and l[:1].islower() else cur + ' ' + l
        else:
            cur = l
        if cur.endswith(TERMINA) and len(l) < W[n] - 5:
            P.append(cur); cur = ''
    if cur: P.append(cur)
    return [re.sub(r'\s+', ' ', p).strip() for p in P]


# ---------------------------------------------------------------------------------------------- ayudas
def antes(t, m):
    i = t.index(m); return t[:i].strip()

def desde(t, m):
    i = t.index(m); return t[i:].strip()

def tras(t, m):
    i = t.index(m); return t[i + len(m):].strip()

def entre(t, a, b):
    return antes(desde(t, a), b) if b else desde(t, a)

def limpia(t):
    t = t.replace('\u0007', '').replace('\x07', '')
    """quita los números de nota pegados al texto (PhysiologusIII, BeauvaisIV, halcyonV) y los espacios sobrantes"""
    t = t.replace('PhysiologusIII', 'Physiologus').replace('BeauvaisIV', 'Beauvais').replace('halcyonV', 'halcyon')
    return re.sub(r'\s+', ' ', t).strip()

TARGET = r'(Individuo|Grupo|Sala|Círculo|Parte|Vista|Estructura|Lugar|Ambiente|Cuerpo)'

def poderes(texto, titulos):
    """un texto con varios poderes seguidos «Título N punto(s), Forma A: …, D: …, O: … descripción (niveles)»: devuelve bloques c/f/p"""
    pos = []
    ini = 0
    for t in titulos:
        m = re.compile(re.escape(t) + r'(?= \d| El coste|,| o )').search(texto, ini)
        if not m: raise SystemExit('no encuentro el poder: ' + t)
        pos.append((m.start(), t)); ini = m.end()
    B = []
    for k, (a, t) in enumerate(pos):
        fin = pos[k + 1][0] if k + 1 < len(pos) else len(texto)
        cuerpo = texto[a + len(t):fin].strip()
        m = re.match(r'(.*?\bO: ' + TARGET + r'(?: Corporal)?)\s*(.*)$', cuerpo)
        if cuerpo.startswith('o '):
            alias, cuerpo = cuerpo.split(',', 1)
            t = t + ' ' + alias.strip(); cuerpo = cuerpo.strip()
            m = re.match(r'(.*?\bO: ' + TARGET + r'(?: Corporal)?)\s*(.*)$', cuerpo)
        B.append({'c': t})
        if m:
            B.append({'f': limpia(m.group(1))})
            if m.group(3): B.append({'p': limpia(m.group(3))})
        else:
            B.append({'p': limpia(cuerpo)})
    return B

def build():
    P = parrafos(lineas())
    SEC = []

    # ---------------------------------------------------------------- Bestias de Virtud
    B = [{'n': 'Las estadísticas y los poderes de cada bestia están en su ficha del Bestiario (reino mágico); aquí va el texto del libro.'}]
    B.append({'h': 'Bestias de Virtud'})
    B.append({'p': limpia(tras(P[1], 'Bestias de Virtud'))})
    B.append({'p': limpia(P[2])})
    B.append({'n': limpia(P[3])})
    B.append({'p': limpia(P[4])})
    B.append({'h': 'Diseñar Bestias de Virtud'})
    B.append({'p': limpia(tras(P[5], 'Diseñar Bestias de Virtud'))})
    B.append({'l': [limpia(P[6]), limpia(P[7]), limpia(P[8])]})
    B.append({'c': 'Concepto'})
    B.append({'p': limpia(tras(P[9], 'Concepto'))})
    B.append({'p': limpia(P[10])})
    B.append({'p': limpia(P[11])})
    B.append({'p': limpia(P[12] + ' ' + P[13])})
    B.extend({'n': limpia(x)} for x in (P[14], P[15], P[16]))
    B.append({'c': 'Estación y habilidades'})
    B.append({'p': limpia(tras(P[17], 'Estación y habilidades'))})
    B.append({'c': 'Poder y cualidades'})
    B.append({'p': limpia(tras(P[18], 'Poder y cualidades'))})
    B.append({'p': limpia(antes(P[19], 'Toques finales'))})
    B.append({'c': 'Toques finales'})
    B.append({'p': limpia(tras(P[19], 'Toques finales'))})
    B.append({'p': limpia(P[20])})
    # sugerencia de familiares
    fam = [limpia(P[68])] + [limpia(P[i]) for i in range(69, 82)]
    fam.append(limpia(antes(P[82], ' Vim:')))
    fam.append(limpia(desde(P[82], 'Vim:')))
    B.append({'caja': 'Sugerencia de Familiares según las Artes', 'p': fam})
    ejem = [('El jabalí negro de la ciénaga', [35, 36]), ('El perro negro del páramo', [50, 51, 52, 53]), ('Caladrius', [84, 85, 86, 87]),
            ('El gallo de virtud', [102, 103, 104]), ('El gran semental de la Camarga', [122, 123]), ('Pentele, un león de virtud', [143, 144, 145, 146, 147, 148]),
            ('La pantera de virtud', [161, 162]), ('El cuervo de virtud', [172, 173, 174, 175]), ('La salamandra de virtud', [197, 198]),
            ('El ciervo de virtud', [221, 222, 223, 224]), ('El ciervo blanco del bosque', [246, 247, 248]), ('El búho sabio del bosque', [261, 262, 263, 264])]
    B.append({'h': 'Bestias de Virtud de Ejemplo'})
    for tit, ids in ejem:
        B.append({'c': tit})
        for i in ids:
            t = P[i]
            if i == 121: t = tras(t, 'caballo blanco.')
            if i == 36: t = antes(t, ' El perro negro del páramo')
            if i == 173: B[-1] = {'p': limpia(P[172] + ' ' + t)}
            elif i == 172: B.append({'p': limpia(t)})
            else: B.append({'p': limpia(t)})
        if tit.startswith('El gran semental'):
            B.insert(len(B) - 2, {'p': limpia(tras(P[121], 'caballo blanco.'))})
    B.append({'h': 'Ideas para Relatos: Bestias de Virtud'})
    RELATOS = ['La locura de un noble', 'A la caza del perro negro', 'El caladrius enjaulado', 'El cacareo del gallo', 'La guía del semental']
    RELATOS2 = ['Bajo la protección de pentele', 'El señuelo de la pantera', 'Un mal augurio', 'Un intruso de sangre fría', 'La cacería mágica', 'El guardián blanco', 'Lo que ha visto el búho']
    for tt, i in list(zip(RELATOS, range(88, 93))) + list(zip(RELATOS2, range(199, 206))):
        B.append({'c': tt.replace('pentele', 'Pentele')})
        B.append({'p': limpia(tras(P[i], tt))})
    SEC.append({'id': 'd-bestias', 'n': 'Bestias de Virtud', 'pags': '69-81', 'bloques': B})

    # ---------------------------------------------------------------- Criaturas de los Bestiarios
    B = [{'h': 'Criaturas de los Bestiarios'}, {'p': limpia(tras(P[265], 'Criaturas de los Bestiarios'))}]
    cortes = [' El Antílope de Virtud', ' Según la Biblia, la Comadreja', ' Los adivinos dicen que el Cuervo', ' El Delfín de Virtud', ' El Elefante de Virtud',
              ' El Hercinia de Virtud', ' El Lince de Virtud']
    for i in range(266, 280):
        t = P[i]
        for c in cortes: t = t.replace(c, '\n' + c.strip())
        for x in t.split('\n'): B.append({'p': limpia(x)})
    B.append({'n': limpia(P[280])})
    B.append({'p': limpia(tras(P[306], 'Ideas para Relatos: Bestiario'))})
    for i in range(307, 314): B.append({'p': limpia(P[i])})
    B.append({'caja': 'Ideas para Relatos: Bestiario', 'p': [limpia(P[i]) for i in range(281, 306)]})
    SEC.append({'id': 'd-bestiarios', 'n': 'Criaturas de los Bestiarios', 'pags': '81-83', 'bloques': B})

    # ---------------------------------------------------------------- Aves de Nefelococigia
    B = [{'h': 'Aves de Nefelococigia'}]
    for i in range(316, 320): B.append({'p': limpia(P[i])})
    B.append({'c': 'Guía para Personajes: Aves de Nefelococigia'})
    B.append({'p': limpia(tras(P[314], 'Aves de Nefelococigia'))}); B.append({'p': limpia(P[315])})
    B.append({'c': 'Poderes de las Aves de Nefelococigia'})
    pw = tras(P[320], 'Poderes de las Aves de Nefelococigia') + ' ' + P[321] + ' ' + P[322] + ' ' + P[323] + ' ' + P[324] + ' ' + P[325] + ' ' + antes(P[326], ' Poder Mágico: 11') + ' ' + tras(P[335], 'Guía para Personajes: Aves de Nefelococigia') + ' ' + P[336]
    B.extend(poderes(pw, ['Ordenar a la bandada', 'El canto del cuervo', 'Tiempo para volar', 'Congregar a la bandada']))
    B.append({'c': 'Vuelo'})
    B.append({'p': limpia(tras(P[337], 'Vuelo') + ' ' + P[338])})
    g = P[345]
    caja = [limpia(entre(g, 'Según el dramaturgo griego', ' Ideas para Relatos: Guardianes Divinos'))]
    B.append({'caja': 'Ideas para Relatos: Guardianes Divinos', 'p': caja})
    SEC.append({'id': 'd-aves', 'n': 'Aves de Nefelococigia', 'pags': '83-85', 'bloques': B})

    # ---------------------------------------------------------------- Gatos mágicos
    B = [{'n': 'La plantilla del gato mágico está en su ficha del Bestiario (reino mágico).'}, {'h': 'Los Gatos Como Ejemplo'},
         {'p': limpia(tras(P[361], 'Plantilla para un personaje Gato Los Gatos Como Ejemplo'))},
         {'h': 'Los Linajes Mágicos de los Gatos'}, {'p': limpia(tras(P[339], 'Los Linajes Mágicos de los Gatos'))}]
    B.append({'c': 'Linaje negro'}); B.append({'p': limpia(tras(P[340], 'Linaje negro'))})
    v = P[341]
    B.append({'p': limpia(antes(v, ' Defectos (o Inferioridades) Habituales:'))}); B.append({'p': limpia(desde(v, 'Defectos (o Inferioridades) Habituales:'))})
    B.append({'p': limpia(P[342])})
    b = tras(P[343], 'Linaje blanco')
    B.append({'c': 'Linaje blanco'}); B.append({'p': limpia(antes(b, ' Virtudes (o Cualidades) Habituales:'))})
    b = desde(b, 'Virtudes (o Cualidades) Habituales:')
    B.append({'p': limpia(antes(b, ' Defectos (o Inferioridades) Habituales:'))}); B.append({'p': limpia(desde(b, 'Defectos (o Inferioridades) Habituales:'))})
    B.append({'p': limpia(P[344])})
    B.append({'c': 'Linaje carey'})
    B.append({'p': limpia(entre(g, 'Este linaje de gatos', ' Según el dramaturgo'))})
    B.append({'p': limpia(tras(g, 'Ideas para Relatos: Guardianes Divinos'))})
    B.append({'p': limpia(P[346])})
    d = P[347]
    B.append({'p': limpia(antes(d, ' Poderes Mágicos Habituales:'))}); B.append({'p': limpia(desde(d, 'Poderes Mágicos Habituales:'))})
    B.append({'h': 'Poderes Mágicos'})
    q = P[348]
    B.append({'p': limpia(entre(q, 'Los jugadores', ' Poderes Mágicos Mayores o Menores de los Gatos'))})
    B.append({'c': 'Poderes Mágicos Mayores o Menores de los Gatos'})
    B.append({'p': limpia(tras(q, 'Poderes Mágicos Mayores o Menores de los Gatos'))})
    B.append({'l': [limpia(P[349]), limpia(P[350])]})
    B.append({'p': limpia(P[351])}); B.append({'p': limpia(P[352])})
    TIT1 = ['Adorable en extremo', 'Alergia menor', 'Alzar a los muertos', 'Arrullo felino', 'Asfixiar a los muertos', 'Atravesar el portal infranqueable', 'Aura de autoridad',
            'Cielo aborregado', 'Dejar sin aliento', 'Drenar energía', 'El gato de la zarzamora', 'Los humanos se pierden fácilmente', 'Maestro de la maleza', 'La maldición del reuma',
            'El miedo del ratón', 'Mirada de víbora', 'Mover objetos con la mente', 'Ojos curiosos', 'Prisión para ratones y aves', 'La ronda del guardián', 'Secar la leche de la vaca',
            'Susurros desde el otro lado']
    B.extend(poderes(' '.join(P[i] for i in range(362, 389)), TIT1))
    B.append({'c': 'Las Protecciones de los Gatos Negros'})
    B.append({'p': limpia(tras(P[389], 'Las Protecciones de los Gatos Negros'))}); B.append({'p': limpia(P[390])})
    pr = ' '.join(P[i] for i in range(391, 395)) + ' ' + antes(P[395], ' Poderes Mágicos Personales de los Gatos')
    pr = antes(pr, ' También se han visto con frecuencia protecciones')
    B.extend(poderes(pr, ['Círculo de protección contra demonios', 'Círculo de protección contra espíritus', 'Círculo de protección contra hadas de los bosques', 'Protección contra animales míticos']))
    B.append({'p': limpia(entre(P[395], 'También se han visto con frecuencia', ' Poderes Mágicos Personales de los Gatos'))})
    B.append({'c': 'Poderes Mágicos Personales de los Gatos'})
    B.append({'p': limpia(tras(P[395], 'Poderes Mágicos Personales de los Gatos'))})
    B.append({'l': [limpia(P[396]), limpia(P[397]), limpia(P[398])]})
    TIT2 = ['Erizarse y bufar', 'Feliántropo', 'Pasar inadvertido', 'Paso sin rastro', 'Resistencia a las garras', 'La sombra del gato', 'Visión diáfana']
    B.extend(poderes(' '.join(P[i] for i in range(399, 412)) + ' ' + antes(P[412], ' Dragones y los de su Especie'), TIT2))
    SEC.append({'id': 'd-gatos', 'n': 'Gatos mágicos', 'pags': '85-89', 'bloques': B})

    # ---------------------------------------------------------------- Dragones
    B = [{'h': 'Dragones y los de su Especie'}, {'p': limpia(tras(P[412], 'Dragones y los de su Especie'))}]
    for i in range(413, 419): B.append({'p': limpia(P[i])})
    B.append({'h': 'Personajes Dragones'}); B.append({'p': limpia(tras(P[419], 'Personajes Dragones'))})
    B.append({'c': 'Concepto'}); B.append({'p': limpia(tras(P[420], 'Concepto'))})
    for i in (421, 422, 423, 424, 425): B.append({'p': limpia(P[i])})
    B.append({'c': 'Estación y habilidades'}); B.append({'p': limpia(tras(P[426], 'Estación y habilidades'))}); B.append({'p': limpia(P[427])})
    B.append({'c': 'Puntuación de poder y cualidades'}); B.append({'p': limpia(tras(P[428], 'Puntuación de poder y cualidades'))}); B.append({'p': limpia(P[429])})
    tp = ' '.join(P[430:436]); tp = tras(tp, 'Puntuación de poder Descripción')
    filas = [[a, limpia(b)] for a, b in re.findall(r'(\d+(?:-\d+)?) (.*?)(?= \d+(?:-\d+)? [A-ZÁÉÍÓÚ]|$)', tp)]
    B.append({'tabla': {'t': 'Puntuaciones de Poder de los dragones y su parentela', 'cab': ['Puntuación de poder', 'Descripción'], 'filas': filas}})
    B.append({'c': 'Opción: Ataques por Constricción'}); B.append({'p': limpia(tras(P[436], 'Opción: Ataques por Constricción'))})
    for i in (437, 438, 439): B.append({'p': limpia(P[i])})
    B.append({'c': 'Garras y Colmillos'}); B.append({'p': limpia(tras(P[440], 'Garras y Colmillos'))}); B.append({'p': limpia(P[441])})
    B.append({'tabla': {'t': 'Combate de garras y colmillos de los dragones', 'cab': ['Ataque', 'Ini', 'Ataq', 'Def', 'Daño'],
                        'filas': [['Garras', '-1', '+2', '+3', '+2'], ['Garras Grandes', '0', '+5', '+3', '+4'], ['Colmillos/Mordisco', '0', '+3', '+1', '+1'], ['Colmillos Grandes', '0', '+4', '+1', '+3']]}})
    B.append({'p': limpia(tras(P[442], 'Colmillos Grandes 0 +4 +1 +3'))}); B.append({'p': limpia(P[443])})
    B.append({'c': 'Guía para Personajes: la Scitalis'})
    B.append({'p': limpia(desde(P[454], 'La scitalis es una serpiente de movimientos lentos'))}); B.append({'p': limpia(P[455])})
    B.append({'c': 'Varkos, el guiverno de fuego'}); B.append({'p': limpia(P[468])})
    B.append({'c': 'Arkliss, el dragón de las marismas'}); B.append({'p': limpia(antes(P[484], ' Polymathes, el dragón bibliotecario'))})
    B.append({'c': 'Polymathes, el dragón bibliotecario'}); B.append({'p': limpia(P[505])}); B.append({'p': limpia(P[506])})
    B.append({'c': 'Guía para Personajes: el Lindworm'}); B.extend({'p': limpia(P[i])} for i in (522, 523, 524))
    rel = []
    for tt, i in zip(['Una sierpe centelleante', 'El “dragón” inofensivo', 'Un ladrón escurridizo', 'Una criatura codiciosa', 'La sierpe escriba'], range(499, 504)):
        t = tras(P[i], tt)
        if i == 503: t = antes(t, ' Ideas para Relatos: Dragones')
        rel.append(tt + '. ' + limpia(t))
    B.append({'caja': 'Ideas para Relatos: Dragones', 'p': rel})
    SEC.append({'id': 'd-dragones', 'n': 'Dragones', 'pags': '89-95', 'bloques': B})

    # ---------------------------------------------------------------- Animales Transformados
    t507 = P[507]
    B = [{'h': 'Animales Transformados'}]
    ep = desde(t507, 'Ya bajó el wyrm')
    B.append({'p': limpia(entre(t507, 'Los efectos místicos', ' Ya bajó el wyrm') + ' ' + tras(P[525], 'Guía para Personajes: el Lindworm'))})
    B.append({'caja': '', 'p': [limpia(ep), '—Saga Völsunga']})
    B.append({'c': 'Informidad'}); B.append({'p': limpia(tras(P[526], 'Informidad'))})
    B.append({'c': 'Virtudes y defectos derivados de la informidad'})
    B.append({'p': limpia(entre(tras(P[527], 'Virtudes y defectos derivados de la informidad'), '', ' Defecto Menor Sobrenatural: Sentidos Informes'))})
    B.append({'l': ['Defecto Menor Sobrenatural: Sentidos Informes', 'Defecto Menor Sobrenatural: Monstruosidad de (Forma)', limpia(P[528]).split(' Defecto Mayor')[0], 'Defecto Mayor Sobrenatural: ' + limpia(P[528]).split('Defecto Mayor Sobrenatural: ')[1], 'Defecto Mayor Sobrenatural: Atado a la Magia']})
    B.append({'c': 'Ejemplos de Animales Informes'}); B.append({'p': limpia(tras(P[529], 'Ejemplos de Animales Informes'))})
    B.append({'c': 'El gato-pez (felis aquatica)'}); B.append({'p': limpia(P[537])}); B.append({'p': limpia(P[538])})
    B.append({'caja': 'Traba Menor para la Alianza: Ganado Informe', 'p': [limpia(tras(P[541], 'Puntuación de Confianza: 0'))]})
    B.append({'c': 'El perro volador (canis volata)'}); B.append({'p': limpia(P[552])})
    B.append({'c': 'Jaula de transformación'}); B.append({'p': limpia(P[548])})
    jaula = limpia(tras(P[549], 'Jaula de transformación') + ' ' + P[550])
    B.append({'caja': 'Jaula de transformación (objeto encantado)', 'p': [antes(jaula, ' La jaula de transformación es una prisión'), desde(jaula, 'La jaula de transformación es una prisión')]})
    B.append({'c': 'Causar Informidad Deliberadamente a los Animales'}); B.append({'p': limpia(tras(P[551], 'Causar Informidad Deliberadamente a los Animales'))})
    B.append({'c': 'Los ratones que incendiaron el granero (mus flammeus)'}); B.append({'p': limpia(P[561])})
    SEC.append({'id': 'd-transf', 'n': 'Animales Transformados', 'pags': '95-98', 'bloques': B})

    # ---------------------------------------------------------------- Entrenar Criaturas
    B = [{'h': 'Entrenar Criaturas'}]
    a = tras(P[562], 'Entrenar Criaturas')
    B.append({'p': limpia(antes(a, ' Animales Domesticados'))})
    B.append({'c': 'Animales Domesticados'}); B.append({'p': limpia(tras(a, 'Animales Domesticados'))}); B.append({'p': limpia(P[563])})
    B.append({'caja': 'Puntos Necesarios para Adiestrar a una Criatura', 'p': ['Poder de la Criatura']})
    B.append({'p': limpia(tras(P[564], 'Poder de la Criatura'))})
    c = P[565]
    B.append({'p': limpia(antes(c, ' Adiestrador hermético'))})
    B.append({'c': 'Adiestrador hermético'}); B.append({'p': limpia(tras(c, 'Adiestrador hermético'))})
    B.append({'caja': 'Puntos de domesticación acumulados cada estación por un adiestrador hermético', 'p': ['Total de Laboratorio de Re(Forma) – Poder de la Criatura']})
    B.append({'p': limpia(tras(P[566], 'Poder de la Criatura'))})
    B.append({'p': limpia(P[567])})
    B.append({'l': [limpia(P[568]), limpia(P[569]), limpia(antes(P[570], ' Adiestrador mágico'))]})
    B.append({'c': 'Adiestrador mágico'}); B.append({'p': limpia(tras(P[570], 'Adiestrador mágico'))})
    B.append({'caja': 'Puntos de domesticación acumulados cada estación por un maestro de las criaturas', 'p': ['Poder del Adiestrador + Manejo de Animales del Adiestrador – Poder de la Criatura']})
    B.append({'p': limpia(tras(P[572], 'Poder de la Criatura'))})
    B.append({'c': 'Adiestrador mundano'}); B.append({'p': limpia(tras(P[573], 'Adiestrador mundano'))})
    p = P[574]
    B.append({'caja': 'Puntos de domesticación acumulados cada estación por un adiestrador mundano', 'p': ['Int del Adiestrador + Manejo de Animales del Adiestrador – Poder de la Criatura']})
    B.append({'p': limpia(entre(tras(p, 'Poder de la Criatura'), '', ' Trucos, Proezas y Tareas'))})
    B.append({'c': 'Trucos, Proezas y Tareas'}); B.append({'p': limpia(tras(p, 'Trucos, Proezas y Tareas'))})
    B.append({'c': 'Lealtad'}); B.append({'p': limpia(tras(P[575], 'Lealtad'))})
    q = P[576]
    B.append({'caja': 'Prueba de lealtad', 'p': ['[Rasgo de Personalidad Leal + dado de estrés] contra [Factor de Dificultad]']})
    resto = tras(q, '[Factor de Dificultad]')
    seg = antes(resto, ' Domesticar Bestias Mundanas')
    B.append({'p': limpia(seg + ' ' + antes(P[577], ' Entrenar habilidades'))})
    mund = tras(q, 'Domesticar Bestias Mundanas')
    B.append({'caja': 'Domesticar Bestias Mundanas', 'p': [limpia(mund)]})
    B.append({'c': 'Entrenar habilidades'}); B.append({'p': limpia(tras(P[577], 'Entrenar habilidades'))}); B.append({'p': limpia(P[578])})
    B.append({'c': 'Grupos entrenados'}); B.append({'p': limpia(entre(tras(P[579], 'Grupos entrenados'), '', ' Ordenar a una criatura'))})
    B.append({'c': 'Ordenar a una criatura'}); B.append({'p': limpia(tras(P[579], 'Ordenar a una criatura'))}); B.append({'p': limpia(P[580])})
    fd = [['Éxito automático', limpia(tras(P[583], 'Éxito automático'))]]
    for i, n in ((584, '6'), (585, '9'), (586, '12')): fd.append([n, limpia(tras(P[i], 'FACTOR DE DIFICULTAD: ' + n))])
    B.append({'tabla': {'t': 'Ordenar a una bestia: Presencia + Manejo de Animales (o Montar o Conocimiento Mágico) + dado de estrés contra Factor de Dificultad', 'cab': ['Factor de Dificultad', 'Tarea'], 'filas': fd}})
    B.append({'c': 'Empatía Animal'}); B.append({'p': limpia(tras(P[587], 'Empatía Animal') + ' ' + P[588])}); B.append({'p': limpia(P[589])}); B.append({'p': limpia(P[590])})
    SEC.append({'id': 'd-entrenar', 'n': 'Entrenar criaturas', 'pags': '98-101', 'bloques': B})
    return SEC

if __name__ == '__main__':
    SEC = build()
    if '--lista' in sys.argv:
        for s in SEC:
            print('=====', s['id'], len(s['bloques']))
            for b in s['bloques']:
                k = list(b)[0]; v = b[k]
                print(' ', k, '|', (v if isinstance(v, str) else json.dumps(v, ensure_ascii=False))[:110])
    else:
        json.dump({'fuente': FUENTE, 'sec': SEC}, open(SALIDA, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        print('escrito', SALIDA, sum(len(s['bloques']) for s in SEC), 'bloques')
