"""El final de «El Reino del Poder Mágico» (Reinos de Poder: La Magia, cap. VIII «Inánimes Mágicos», impresas pp. 147-172) para la
página #reino-magico (js/app/saga/reino-magico.js, grupo e): data/rm-e.json.

  python -X utf8 herramientas/rm_e.py

Lee libros/es/rop-m.pdf con pdftotext -raw (orden de lectura), páginas 148 a 174 del PDF (la impresa es una menos). Se toma el texto
tal cual lo dice el libro: la introducción del capítulo, la vis extraordinaria, dedicada y almacenada, las Hierbas y Objetos de Virtud,
los árboles y los elementales, con sus tablas, recuadros e Ideas para Relatos. Las fichas («Guía para Personajes») de la raíz de
mandrágora, el árbol animado, Amiculum, el kelpie y los cuatro elementales están en el Bestiario (reino mágico): aquí solo el texto
del libro que las acompaña. Los recuadros se sacan antes de unir los párrafos y se ponen donde corresponde.
Texto de «Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'rop-m.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'rm-e.json')
FUENTE = '«Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)'

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-raw', '-f', '148', '-l', '173', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    L = [l.rstrip() for l in t.replace('\x0c', '\n').split('\n')]
    L = [l for l in L if l.strip() and not re.fullmatch(r'\d{3}', l.strip())]
    i = next(k for k, l in enumerate(L) if l.startswith('l poder de la magia'))
    L = L[i:]
    L[0] = 'E' + L[0]   # la capitular «E» del libro va aparte en el PDF
    return L

def ix(L, txt, desde=0):
    for i in range(desde, len(L)):
        if L[i].strip().startswith(txt):
            return i
    raise SystemExit('no encuentro: ' + txt)

def corta(L, a, b=None, desde=0):
    """quita de L el tramo que va de la línea a (incluida) a la b (excluida) y lo devuelve: (L sin él, tramo)"""
    i = ix(L, a, desde)
    j = ix(L, b, i + 1) if b else len(L)
    return L[:i] + L[j:], L[i:j]

def tramo(L, a, b=None, desde=0):
    i = ix(L, a, desde)
    j = ix(L, b, i + 1) if b else len(L)
    return L[i:j]

F = G.F
TERMINA = tuple(x for x in G.TERMINA if x != ';')
FORMULA = re.compile(r'^(Cr|Mu|Pe|In|Re)[A-Za-z(), ]{0,18}? (\d+ )?\((Base|Como)')
SEC = []

def seccion(id, n, pags, B):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': B})

def par2(lines, heads=(), largo=False):
    """párrafos de unas líneas (como guernicus_castas.parrafos), con dos añadidos: una fórmula de poder o de efecto («ReCo 30 (Base 15…)»)
    acaba cuando cierra su último paréntesis, y las líneas que empiezan por F van sueltas"""
    out, cur = [], ''
    ls = sorted(len(x.strip()) for x in lines if x.strip() and x.strip() not in heads and not x.startswith(F))
    ancho = ls[int(len(ls) * 0.9)] if ls else 0
    for n, x in enumerate(lines):
        x = x.replace('CAPÍTULO', '').strip()
        if not x:
            continue
        if x in heads or x.startswith(F):
            if cur: out.append(cur); cur = ''
            out.append(x)
            continue
        if cur:
            cur = cur[:-1] + x if (cur.endswith('-') and not cur.endswith(' -') and x[:1].islower()) else cur + ' ' + x
        else:
            cur = x
        sig = next((y.strip() for y in lines[n + 1:] if y.strip()), '')
        baja = bool(sig) and sig[:1].islower() and sig not in heads and not sig.startswith(F)
        sigue = baja or largo and len(x) >= ancho - 2 and n + 1 < len(lines) and lines[n + 1].strip()[:1].isupper() and not lines[n + 1].strip() in heads and not FORMULA.match(lines[n + 1].strip()) and cur.endswith('.')
        if (cur.endswith(TERMINA) and not sigue and not baja) or (FORMULA.match(cur) and cur.endswith(')') and cur.count('(') == cur.count(')')):
            out.append(cur); cur = ''
    if cur: out.append(cur)
    return [re.sub(r'\s+', ' ', t).replace('Re(In) He', 'Re(In)He').strip() for t in out]

def B(lines, h=(), c=()):
    """bloques de unas líneas: los títulos h y c van sueltos y las líneas con F van como {f}"""
    out = []
    for t in par2(lines, tuple(h) + tuple(c)):
        if t in h: out.append({'h': t})
        elif t in c: out.append({'c': t})
        elif t.startswith(F): out.append({'f': t[len(F):].strip()})
        else: out.append({'p': t})
    return out

def spell(lines):
    """un ejemplo de vis o un hechizo: título, nivel / penetración / alcance, descripción y el cálculo entre paréntesis"""
    t = lines[0].strip(); k = 1; cab = []
    while k < 5 and re.match(r'^(\S+ Nivel\b|Penetración\b|A: )', lines[k]):
        cab.append(lines[k].strip()); k += 1
    i = next(n for n in range(k, len(lines)) if re.match(r'^\((Base|Efecto|Como)', lines[n].lstrip()))
    ef = ' '.join(x.strip() for x in lines[i:])
    return [{'c': t}, {'f': ' · '.join(cab)}] + B(lines[k:i]) + [{'n': re.sub(r'(\w)- (?=[a-záéíóúñ])', r'\1', ef).replace('  ', ' ')}]

def spells(lines, titulos):
    """varios ejemplos seguidos: cada uno desde su título hasta el siguiente"""
    pos = [next(n for n, l in enumerate(lines) if l.strip() == t) for t in titulos] + [len(lines)]
    out = []
    for a, b in zip(pos, pos[1:]):
        out += spell(lines[a:b])
    return out

def ideas(titulo, lineas, titulos):
    out, cur = [], None
    for l in lineas:
        if l.strip() in titulos:
            if cur: out.append(cur)
            cur = [l.strip(), []]
        elif cur is not None:
            cur[1].append(l)
    out.append(cur)
    items = []
    for t, ls in out:
        items.append(t); items.append(re.sub(r'\s+', ' ', re.sub(r'(?<=\w)-\s+(?=[a-záéíóúñ])', '', ' '.join(x.strip() for x in ls))).strip())
    return {'caja': titulo, 'p': items}

def caja(titulo, lineas, heads=()):
    return {'caja': titulo, 'p': [t[len(F):] if t.startswith(F) else t for t in par2(lineas, heads)]}

def filas_dos(lineas):
    """líneas «Nombre: valor» (el valor puede seguir en la línea de abajo)"""
    out = []
    for l in lineas:
        l = l.strip()
        if ':' in l and not out or (':' in l and re.match(r'^[A-ZÁÉÍÓÚ][^:]{1,30}: ', l)):
            n, v = l.split(': ', 1); out.append([n, v])
        else:
            out[-1][1] += ' ' + l
    return out

def leer_todo():
    L = leer()
    def une2(a, b, antes=''):
        i = ix(L, a)
        assert L[i + 1].strip().startswith(b), (a, b)
        L[i] = antes + L[i].strip() + ' ' + L[i + 1].strip(); del L[i + 1]
    une2('TOTAL DE ENRIQUECIMIENTO:', 'Inteligencia', F)
    i = ix(L, 'NIVEL DE ENRIQUECIMIENTO'); L[i] = F + L[i]
    i = ix(L, 'Vis Extraordinaria Que Emula'); assert L[i + 1].strip() == 'Encantamientos Menores'; L[i] = 'Vis Extraordinaria Que Emula Encantamientos Menores'; del L[i + 1]
    i = ix(L, 'Vis Extraordinaria Que Emula', i + 1); assert L[i + 1].strip() == 'Hechizos'; L[i] = 'Vis Extraordinaria Que Emula Hechizos'; del L[i + 1]
    for a, b in (('Brujos e Inánimes de', 'Virtud Enriquecidos'), ('Magi Herméticos e Inánimes', 'de Virtud Enriquecidos'), ('Objetos con', 'Consciencia'),
                 ('Opción: Habilidad de Pelea', 'para Árboles Animados'), ('Tamaño, Poder y Características', 'de los Elementales')):
        une2(a, b)
    for k in range(2):   # «Bonos por Forma y Material / de las Hierbas de Virtud» y «… de los Objetos de Virtud»
        i = ix(L, 'Bonos por Forma y Material', 0 if k == 0 else ix(L, 'Bonos por Forma y Material') + 2 if False else 0)
    i = next(n for n, l in enumerate(L) if l.strip() == 'Bonos por Forma y Material' and L[n + 1].strip() == 'de las Hierbas de Virtud'); L[i] += ' de las Hierbas de Virtud'; del L[i + 1]
    i = next(n for n, l in enumerate(L) if l.strip() == 'Bonos por Forma y Material' and L[n + 1].strip() == 'de los Objetos de Virtud'); L[i] += ' de los Objetos de Virtud'; del L[i + 1]
    # las dos líneas de datos de cada poder de los elementales («0 puntos, Ini (Rap – 2), Terram» y «A: Toque, D: Solar, O: Individuo») van juntas
    for t in ('Aplastar', 'Huella roja', 'Saciar la sed', 'Ahogar', 'Toque helado', 'Los ojos del río', 'Asfixiar', 'Disolución', 'El toque de júpiter', 'Quemar', 'Embelesar', 'El calor de la forja'):
        i = next(n for n, l in enumerate(L) if l.strip() == t and re.match(r'^\d', L[n + 1].strip()))
        L[i + 1] = F + L[i + 1].strip() + ' · ' + L[i + 2].strip(); del L[i + 2]
    # los hechizos del recuadro de los elementales
    for t in ('CrAq 30', 'ReIg 20'):
        i = ix(L, t); assert L[i].strip() == t; L[i] = F + t + ' · ' + L[i + 1].strip(); del L[i + 1]
    return L

def main():
    L = leer_todo()
    def sl(a, b=None, desde=0, exacta=False):
        i = next(n for n in range(desde, len(L)) if (L[n].strip() == a if exacta else L[n].strip().startswith(a)))
        j = len(L) if b is None else next(n for n in range(i + 1, len(L)) if (L[n].strip() == b if exacta else L[n].strip().startswith(b)))
        return L[i:j]
    def saca(a, b, incluye_b=False):
        i = ix(L, a); j = ix(L, b, i + 1) + (1 if incluye_b else 0)
        t = L[i:j]; del L[i:j]; return t
    # ---- recuadros que interrumpen el texto
    c_ideas1 = saca('El secreto de la culpa', 'Ideas para Relatos: Vis Extraordinaria que Emula Encantamientos', True)
    c_ideas2 = saca('Las manzanas enigmáticas', 'Ideas para Relatos: Vis Extraordinaria que Emula Hechizos', True)
    c_costes = saca('COSTE DE LA FUENTE DE VIS', 'Los Puntos de Construcción de la vis')
    c_brujos = saca('El Enriquecimiento de Inánimes de Virtud per-', 'Brujos e Inánimes de Virtud Enriquecidos', True)
    c_magi = saca('Por lo general, los magi no pueden', 'Magi Herméticos e Inánimes de Virtud Enriquecidos', True)
    c_bonos_h = saca('Centaura: +3 volar', 'Bonos por Forma y Material de las Hierbas', True)
    nota_vi = L.pop(ix(L, 'VI N. del T.')).strip()
    c_bonos_o = saca('Bufonites: +3 detectar veneno', 'Bonos por Forma y Material de los Objetos', True)
    c_pelea = saca('Para simplificar', 'A medida que la alianza recolecta'); 
    i = ix(L, 'Opción: Habilidad de Pelea para Árboles Animados'); t_pelea = L.pop(i)
    c_guerra = saca('A medida que la alianza recolecta', 'Ideas para Relatos: La Guerra de los Árboles', True)
    c_grito = saca('Hay un árbol de los ahorcados', 'Ideas para Relatos: El Grito de la Mandrágora', True)
    c_kelpie_id = saca('Uno de los jefes de un clan', 'Ideas para Relatos: Domesticar un Kelpie', True)
    c_hech_el = saca('Creo (forma elemental)', 'Nuevos Hechizos Elementales y Guías para Hechizos', True)
    c_digr = saca('Una Digresión Acerca de la Física', 'Estación y habilidades')
    c_tam = saca('Tamaño, Poder y Características de los Elementales', 'El niño olvidado')
    c_el_ideas = saca('El niño olvidado', 'Ideas para Relatos: Elementales', True)
    # ---- fichas («Guía para Personajes»): están en el Bestiario; solo se guarda el texto del libro que las acompaña
    l_arbol = saca('Estas son las estadísticas que hay que utilizar', 'Guía para Personajes: Árbol Animado')
    saca('Poder Mágico: No tiene', 'Guía para Personajes: Árbol Animado', True) if False else None
    i = ix(L, 'Poder Mágico: No tiene'); j = ix(L, 'Guía para Personajes: Árbol Animado', i) + 1; del L[i:j]
    l_mand = saca('La Mandrágora de Virtud se puede encontrar', 'Guía para Personajes: Raíz de Mandrágora de Virtud')
    i = ix(L, 'Poder Mágico: 5'); j = ix(L, 'Guía para Personajes: Raíz de Mandrágora de Virtud', i) + 1; del L[i:j]
    l_amic = saca('Amiculum fue encantado', 'Kelpie')
    i = ix(L, 'Amiculum, la capa mágica'); j = ix(L, 'Kelpie', i); del L[i:j]
    for a, b in (('Poder Mágico: 20 (Aquam)', 'Guía para Personajes: Kelpie'), ('Poder Mágico: 15 (Terram)', 'Guía para Personajes: Elemental de Tierra'),
                 ('Poder Mágico: 15 (Aquam)', 'Guía para Personajes: Elemental de Agua'), ('Poder Mágico: 15 (Auram)', 'Guía para Personajes: Elemental de Aire'),
                 ('Poder Mágico: 15 (Ignem)', 'Guía para Personajes: Elemental de Fuego')):
        i = ix(L, a); j = ix(L, b, i) + 1; del L[i:j]
    return L, dict(sl=sl, c_ideas1=c_ideas1, c_ideas2=c_ideas2, c_costes=c_costes, c_brujos=c_brujos, c_magi=c_magi, c_bonos_h=c_bonos_h, nota_vi=nota_vi,
                   c_bonos_o=c_bonos_o, c_pelea=c_pelea, t_pelea=t_pelea, c_guerra=c_guerra, c_grito=c_grito, c_kelpie_id=c_kelpie_id, c_hech_el=c_hech_el,
                   c_digr=c_digr, c_tam=c_tam, c_el_ideas=c_el_ideas, l_arbol=l_arbol, l_mand=l_mand, l_amic=l_amic)

def construye(L, V):
    sl = V['sl']
    ex = lambda a, b=None, desde=0: sl(a, b, desde, True)
    # ------------------------------------------------------------------ vis extraordinaria
    H1 = 'Vis Extraordinaria Que Emula Encantamientos Menores'; H2 = 'Vis Extraordinaria Que Emula Hechizos'
    T1 = ['El espejo de vis intellego', 'El témpano de vis perdo', 'La esfera de luz de vis ignem', 'El torbellino de vis auram', 'El muérdago de vis herbam', 'La risa de vis mentem', 'El azufre de vis vim']
    T2 = ['Semillas de vis creo', 'Rama de fresno de vis muto', 'Ramillete de romero de vis rego', 'Huevo de vis animal', 'Gota de agua de manantial de vis aquam', 'Milenrama de vis corpus', 'Cristal de vis imaginem', 'Moneda de plata de vis terram']
    b = B(sl('El poder de la magia', 'Vis'))
    b += [{'h': 'Vis'}] + B(ex('Vis', 'Vis Extraordinaria')[1:])
    b += [{'h': 'Vis Extraordinaria'}] + B(ex('Vis Extraordinaria', H1)[1:])
    b += [{'h': H1}] + B(sl(H1, T1[0])[1:])
    b += spells(sl(T1[0], H2), T1)
    b.append(ideas('Ideas para Relatos: Vis Extraordinaria que Emula Encantamientos Menores', V['c_ideas1'][:-1], ('El secreto de la culpa', 'Un descubrimiento helado', 'La iluminación mal concebida', 'Brisas de primavera', 'Instinto no natural', 'Risas y alegría', 'El hechicero informe')))
    seccion('e-vis-ext', 'Vis extraordinaria', '147-149', b)
    b = [{'h': H2}] + B(sl(H2, T2[0])[1:])
    b += spells(sl(T2[0], 'Vis Dedicada'), T2)
    b.append(ideas('Ideas para Relatos: Vis Extraordinaria que Emula Hechizos', V['c_ideas2'][:-1], ('Las manzanas enigmáticas', 'El pendenciero y la rama', 'Changeling', 'Vis venenosa', 'La sequía mortal', 'El poder de la curación', 'El muerto viviente', 'El boina roja paralizado')))
    seccion('e-vis-hech', 'Vis que emula hechizos', '150-151', b)
    # ------------------------------------------------------------------ vis dedicada
    seccion('e-vis-ded', 'Vis dedicada', '150-151', [{'h': 'Vis Dedicada'}] + B(sl('Vis Dedicada', 'Almacenar Vis')[1:], c=('Uso con hechizos', 'Uso en el estudio', 'Uso para encantamientos')))
    # ------------------------------------------------------------------ almacenar vis
    A = sl('Almacenar Vis', 'Costes para la creación de la alianza')
    k = next(n for n, l in enumerate(A) if l.startswith('Vis Animal:'))
    efectos = []
    for l in A[k:]:
        if re.match(r'^Vis [A-Z][a-z]+: ', l): efectos.append(l.strip())
        else: efectos[-1] += ' ' + l.strip()
    efectos = [re.sub(r'(\w)- (?=[a-záéíóúñ])', r'\1', e) for e in efectos]
    b = [{'h': 'Almacenar Vis'}] + B(A[1:k]) + [{'l': efectos}]
    b += [{'h': 'Costes para la creación de la alianza'}] + B(ex('Costes para la creación de la alianza', 'Vis insustancial')[1:-0 or None])
    # los cuatro costes («COSTE DE…») van en un recuadro, después del texto que los presenta
    cc = V['c_costes']; grupos, cur = [], []
    for l in cc:
        if l.startswith('COSTE DE') and cur and (l.startswith('COSTE DE LA FUENTE') or l.startswith('COSTE DE LAS RESERVAS')) and not cur[-1].startswith('COSTE'):
            grupos.append(cur); cur = []
        cur.append(l.strip())
    grupos.append(cur)
    caja_c = {'caja': '', 'p': [re.sub(r'(\w)- (?=[a-záéíóúñ])', r'\1', re.sub(r'\s+', ' ', ' '.join(g))) for g in grupos]}
    i = next(n for n, x in enumerate(b) if x.get('p', '').startswith('Los Puntos de Construcción de la vis'))
    b.insert(i, caja_c)
    b += [{'h': 'Vis insustancial'}]
    VI = sl('Vis insustancial', 'Hierbas y Objetos de Virtud', 0, False)
    VI = ex('Vis insustancial', None)
    i0 = next(n for n, l in enumerate(VI) if l.strip() == 'Recipiente de vis efímera'); i1 = next(n for n, l in enumerate(VI) if l.startswith('Hierbas y Objetos de Virtud') and n > i0)
    b += B(VI[1:i0]) + spell(VI[i0:i1])
    seccion('e-vis-alm', 'Almacenar vis', '151-152', b)
    # ------------------------------------------------------------------ hierbas y objetos de virtud: Enriquecer
    i0 = next(n for n, l in enumerate(L) if l.strip() == 'Hierbas y Objetos de Virtud')
    EN = sl('Hierbas y Objetos de Virtud', 'Hierbas de Virtud', i0, ) if False else None
    EN = L[i0:next(n for n in range(i0 + 1, len(L)) if L[n].strip() == 'Hierbas de Virtud')]
    b = [{'h': 'Hierbas y Objetos de Virtud'}] + B(EN[1:], c=('Enriquecer Un Inánime De Virtud',))
    b.append(caja('Brujos e Inánimes de Virtud Enriquecidos', V['c_brujos'][:-1]))
    b.append(caja('Magi Herméticos e Inánimes de Virtud Enriquecidos', V['c_magi'][:-1]))
    seccion('e-enriq', 'Hierbas y Objetos de Virtud: Enriquecer', '153-154', b)
    # ------------------------------------------------------------------ las hierbas
    HV = ['Centaura', 'Cincoenrama', 'Hierba doncella', 'Hinojo', 'Muérdago', 'Poleo']
    H = L[next(n for n, l in enumerate(L) if l.strip() == 'Hierbas de Virtud'):]
    H = H[:next(n for n, l in enumerate(H) if l.strip() == 'Objetos de Virtud')]
    b = [{'h': 'Hierbas de Virtud'}] + B(H[1:], c=HV)
    b.append({'tabla': {'t': 'Bonos por Forma y Material de las Hierbas de Virtud', 'cab': ['Hierba de Virtud', 'Bono'], 'filas': filas_dos(V['c_bonos_h'][:-1])}})
    seccion('e-hierbas', 'Hierbas de Virtud', '154-155', b)
    # ------------------------------------------------------------------ los objetos
    OV = ['Amatista', 'Azabache', 'Bufonites', 'Concha de almeja', 'Esmeralda', 'Hematites', 'Ópalo', 'Topacio', 'Zafiro', 'Clach crubain', 'Cornu ammonis', 'Glossopetrae', 'Ovum anguinum', 'Panes de hadasVI', 'Piedra de rayo']
    O = L[next(n for n, l in enumerate(L) if l.strip() == 'Objetos de Virtud'):]
    O = O[:next(n for n, l in enumerate(O) if l.strip() == 'Árboles con Consciencia')]
    b = [{'h': 'Objetos de Virtud'}] + B(O[1:], h=('Formas Petrificadas',), c=OV)
    for x in b:
        if x.get('c') == 'Panes de hadasVI': x['c'] = 'Panes de hadas'
    b.append({'n': V['nota_vi']})
    b.append({'tabla': {'t': 'Bonos por Forma y Material de los Objetos de Virtud', 'cab': ['Objeto de Virtud', 'Bono'], 'filas': filas_dos(V['c_bonos_o'][:-1])}})
    seccion('e-objetos', 'Objetos de Virtud', '155-157', b)
    # ------------------------------------------------------------------ árboles con consciencia, objetos con consciencia y el kelpie
    A = L[next(n for n, l in enumerate(L) if l.strip() == 'Árboles con Consciencia'):]
    A = A[:next(n for n, l in enumerate(A) if l.strip() == 'Objetos con Consciencia')]
    i = next(n for n, l in enumerate(A) if l.strip() == 'Endrino')
    b = [{'h': 'Árboles con Consciencia'}] + B(A[1:i], c=('Árboles Animados', 'Árboles de Virtud', 'Avellano'))
    b.append(caja('Opción: Habilidad de Pelea para Árboles Animados', V['c_pelea']))
    b.append(ideas('Ideas para Relatos: La Guerra de los Árboles', V['c_guerra'][:-1], ()) if False else caja('Ideas para Relatos: La Guerra de los Árboles', V['c_guerra'][:-1]))
    b.append(caja('Guía para Personajes: Árbol Animado (la ficha está en el Bestiario)', V['l_arbol']))
    b.append(caja('Guía para Personajes: Raíz de Mandrágora de Virtud (la ficha está en el Bestiario)', V['l_mand']))
    b.append(caja('Ideas para Relatos: El Grito de la Mandrágora', V['c_grito'][:-1]))
    b += B(A[i:], c=('Endrino', 'Roble', 'Serbal'))
    M = L[next(n for n, l in enumerate(L) if l.strip() == 'Objetos con Consciencia'):]
    M = M[:next(n for n, l in enumerate(M) if l.strip() == 'Elementales')]
    j = next(n for n, l in enumerate(M) if l.strip() == 'Kelpie')
    b += [{'h': 'Objetos con Consciencia'}] + B(M[1:j])
    b.append(caja('Amiculum, la capa mágica (la ficha está en el Bestiario)', V['l_amic']))
    b += [{'h': 'Kelpie'}] + B(M[j + 1:])
    b.append(caja('Ideas para Relatos: Domesticar un Kelpie', V['c_kelpie_id'][:-1]))
    seccion('e-arboles', 'Árboles, objetos con consciencia y el kelpie', '157-163', b)
    # ------------------------------------------------------------------ elementales
    E = L[next(n for n, l in enumerate(L) if l.strip() == 'Elementales'):]
    E = E[:next(n for n, l in enumerate(E) if l.strip() == 'Elementales de Tierra')]
    c = ('Magia y Elementales', 'Diseñar Elementales', 'Concepto', 'Estación y habilidades', 'Poder y cualidades', 'Combate elemental', 'Poderes elementales')
    def cual(a, b_=None):
        i = next(n for n, l in enumerate(E) if l.strip() == a)
        j = len(E) if b_ is None else next(n for n, l in enumerate(E) if l.strip() == b_ and n > i)
        return E[i:j]
    b = [{'h': 'Elementales'}] + B(cual('Los elementales son criaturas mágicas constituidas', 'Magia y Elementales'))
    b += B(cual('Magia y Elementales', 'Diseñar Elementales'), c=c)
    b += B(cual('Diseñar Elementales', 'Concepto'), c=c)
    # el recuadro de los hechizos elementales
    ch = V['c_hech_el'][:-1]
    b.append(caja('Nuevos Hechizos Elementales y Guías para Hechizos', ch, ('Creo (forma elemental)', 'Muto (forma elemental)', 'Perdo (forma elemental)', 'Rego (forma elemental)', 'Nuevos hechizos elementales', 'Rarefacer el agua cruda', 'Doblegar al fuego vivo')))
    T = cual('Concepto', 'Estación y habilidades')
    k = next(n for n, l in enumerate(T) if l.strip() == 'Elemento Característica no negativa')
    b += B(T[:k], c=c)
    filas = [[l.strip().split(' ', 1)[0], l.strip().split(' ', 1)[1]] for l in T[k + 1:k + 5]]
    b.append({'tabla': {'t': 'Elemento y Característica no negativa', 'cab': ['Elemento', 'Característica no negativa'], 'filas': filas}})
    b += B(T[k + 5:])
    b.append(caja('Una Digresión Acerca de la Física', V['c_digr'][1:]))
    b += B(cual('Estación y habilidades', 'Combate elemental'), c=c)
    # la tabla de Tamaño, Poder y Características
    ct = V['c_tam']; kk = next(n for n, l in enumerate(ct) if re.match(r'^\d+ [-+]?\d+ ', l.strip()))
    filas = []
    for l in ct[kk:]:
        m = re.match(r'^(\d+) ([-+]?\d+) (.*)$', l.strip()); filas.append([m.group(1), m.group(2), m.group(3)])
    b.append({'caja': ct[0].strip(), 'p': par2(ct[1:kk - 1])})
    b.append({'tabla': {'t': 'Tamaño, Poder y Características de los Elementales', 'cab': ['Poder', 'Tamaño', 'Características'], 'filas': filas}})
    b += B(cual('Combate elemental', 'Poderes elementales'), c=c)
    b += B(cual('Poderes elementales'), c=c)
    b.append(ideas('Ideas para Relatos: Elementales', V['c_el_ideas'][:-1], ('El niño olvidado', 'El mar inclemente', 'Es la hora de comer en el almacén de vis')))
    seccion('e-elem', 'Elementales', '163-167', b)
    # ------------------------------------------------------------------ los cuatro tipos de elementales
    X = L[next(n for n, l in enumerate(L) if l.strip() == 'Elementales de Tierra'):]
    PW = ('Aplastar', 'Huella roja', 'Saciar la sed', 'Ahogar', 'Toque helado', 'Los ojos del río', 'Asfixiar', 'Disolución', 'El toque de júpiter', 'Quemar', 'Embelesar', 'El calor de la forja')
    b = B(X, h=('Elementales de Tierra', 'Elementales de Agua', 'Elementales de Aire', 'Elementales de Fuego'), c=('Poderes de ejemplo',) + PW)
    seccion('e-elem-tipos', 'Los cuatro tipos de elementales', '167-172', b)
    return b

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'vuelca':
        for i, l in enumerate(leer()):
            print(i, l)
        sys.exit()
    L, V = main()
    construye(L, V)
    if 'escribe' in sys.argv:
        with open(SALIDA, 'w', encoding='utf8') as f:
            json.dump({'fuente': FUENTE, 'sec': SEC}, f, ensure_ascii=False, indent=1)
            f.write('\n')
    for s in SEC:
        print(s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
        for b in s['bloques']:
            k = list(b)[0]
            if k in 'hc': print('   ', k, b[k])
            elif k == 'l': print('    lista', len(b['l']))
            elif k == 'caja': print('    caja', b['caja'][:50], len(b['p']))
            elif k == 'tabla': print('    tabla', b['tabla']['t'][:50], len(b['tabla']['filas']))
    print('quedan sin usar', len(L), 'líneas')
