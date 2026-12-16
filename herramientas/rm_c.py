"""«El Reino del Poder Mágico» (Reinos de Poder: La Magia), caps. VI «Espíritus Mágicos» (pp. 102-123) y VII «Humanos Mágicos»
(pp. 124-145) para la página «El Reino del Poder Mágico» (js/app/saga/reino-magico.js, grupo C): data/rm-c.json.

  python -X utf8 herramientas/rm_c.py

Lee libros/es/rop-m.pdf con pdftotext -raw (la página PDF es la impresa más uno), páginas 104 a 146. Se toman las reglas y su texto,
tal cual lo dice el libro (con sus erratas); las fichas de personajes (Adranus, Rhenus, Sir Giles, Barcas, Rok, Lise, renacidos…)
no están: ya están en el Bestiario. El PDF mete los recuadros en medio del texto, así que se cortan por la primera línea de cada
trozo (CORTES, en el orden en que salen en el PDF) y se ponen detrás del párrafo que interrumpen. Las páginas de título (con texto
de relleno) se quitan. Texto de «Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'rop-m.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'rm-c.json')
FUENTE = '«Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)'
BOLO = '\x07'
TERMINA = ('.', '!', '?', '…')


def leer():
    L = []
    for p in range(104, 147):
        if p == 125:                                             # página de título (solo relleno)
            continue
        t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-raw', '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
        ls = [l.rstrip() for l in t.replace('\x0c', '\n').split('\n')]
        if any(l.startswith('dignum amaverun') for l in ls):          # página de título con texto de relleno
            ls = ls[[l.startswith('dignum amaverun') for l in ls].index(True) + 1:]
        L += [l for l in ls if not re.fullmatch(r'\d{3}', l.strip())]
    L = [l for l in L if l.strip() != '']
    # letras capitales que el PDF pierde
    L = [('Los espíritus constituyen' + l[len('os espíritus constituyen'):]) if l.startswith('os espíritus constituyen') else l for l in L]
    L = [('El reino de la Magia' + l[len('l reino de la Magia'):]) if l.startswith('l reino de la Magia') else l for l in L]
    return L


def une_lineas(L, dos):
    """une líneas de títulos que el PDF parte en dos"""
    out, i = [], 0
    while i < len(L):
        if i + 1 < len(L) and (L[i].strip(), L[i + 1].strip()) in dos:
            out.append(L[i].strip() + ' ' + L[i + 1].strip()); i += 2
        else:
            out.append(L[i]); i += 1
    return out


def busca(L, marca, desde):
    exacta = marca.startswith('=')
    m = marca[1:] if exacta else marca
    for i in range(desde, len(L)):
        if (L[i].strip() == m) if exacta else L[i].strip().startswith(m):
            return i
    raise SystemExit('no encuentro: ' + marca + ' (desde ' + str(desde) + ': ' + (L[desde] if desde < len(L) else '') + ')')


# (marca, acción, sección, título, extras); acción: T texto de la sección · X se tira (fichas) · B recuadro · I ideas para relatos
# B/I llevan el título como última línea del recuadro (se quita), 'cola' es el número de líneas de ese título
CORTES = [
    ('Los espíritus constituyen', 'T', 'esp'),
    ('Taxonomía del Mundo Invisible', 'B', 'tipos', 'Taxonomía del Mundo Invisible', {'cab': 1}),
    ('Los Espíritus como Fuentes de Vis', 'B', 'tipos', 'Los Espíritus como Fuentes de Vis', {'cab': 1}),
    ('contra un Factor de Dificultad', 'T', 'esp'),
    ('=Démones', 'B', 'tipos', 'Démones', {'cab': 1}),
    ('cuerpo que está extremadamente herido', 'T', 'esp'),
    ('=Espíritus Etéreos', 'T', 'tipos'),
    ('=La flora de un junco', 'X'),
    ('=Espíritus de los Elementos', 'T', 'tipos'),
    ('=Imago zwergenstimme', 'X'),
    ('Eidola, Espíritus de las Emociones', 'T', 'tipos'),
    ('=El espíritu de la vanidad', 'X'),
    ('=Marabunta', 'I', 'tipos', 'Ideas para Relatos: Espíritus Etéreos', {'cola': 1, 'cabezas': ['Marabunta', '¡Atrapados!', 'El espíritu vanidoso', 'Las desgracias del mundo']}),
    ('MuIm 15 (Base 3', 'X'),
    ('Genii Loci, Espíritus de los Lugares', 'T', 'tipos'),
    ('=Espíritus de Hechizos', 'B', 'tipos', 'Espíritus de Hechizos', {'cab': 1}),
    ('para después seguir atormentando', 'T', 'tipos'),
    ('=La Jarra de Pandora', 'B', 'tipos', 'La Jarra de Pandora', {'cab': 1}),
    ('Crea cada Aspecto', 'T', 'tipos'),
    ('=Genii, Dioses y Cultos', 'B', 'tipos', 'Genii, Dioses y Cultos', {'cab': 1}),
    ('y los cuerpos celestiales', 'T', 'tipos'),
    ('Ledea de la Casa Merinita', 'I', 'tipos', 'Ideas para Relatos: Apoteosis Feérica', {'cola': 1, 'cabezas': []}),
    ('=Espíritus y Magia', 'T', 'magia'),
    ('A primera vista, podría parecer', 'B', 'magia', 'Conexiones Arcanas, Nombres Verdaderos y Synthemata', {'cola': 1}),
    ('Ejemplos de Espíritus de Lugares', 'T', 'lugares'),
    ('Todos los hechizos para invocar', 'I', 'magia', 'Nuevas Guías y Hechizos Espirituales', {'cola': 1, 'cabezas': ['Nuevas guías de intellego (forma)', 'Nuevo hechizo de intellego', 'Nuevas guías de rego (forma)', 'Nuevas guías de rego vim']}),
    ('de forma violenta y espectacular', 'T', 'lugares'),
    ('=Adranus, el espíritu del etna', 'X'),
    ('=Las Cataratas del Rin', 'T', 'lugares'),
    ('=Rhenus, el espíritu del rin', 'X'),
    ('=El Desierto de al-Meraya', 'T', 'lugares'),
    ('=Fuego e ira', 'I', 'lugares', 'Ideas para Relatos: Espíritus de Lugares', {'cola': 1, 'cabezas': ['Fuego e ira', 'El torrente liberado', 'Solo en el desierto', 'El pescador privilegiado', 'La cueva de las maravillas']}),
    ('fronteras. Los ciudadanos', 'T', 'lugares'),
    ('=Al- meraya', 'X'),
    ('=El Lago Brienz', 'T', 'lugares'),
    ('=Brienz', 'X'),
    ('=La Cueva de Aillwee', 'T', 'lugares'),
    ('=Aillwee', 'X'),
    ('=Fantasmas', 'T', 'fantasmas'),
    ('Los cuentos medievales y las ilustraciones', 'B', 'fantasmas', 'Los Muertos sin Descanso en las Leyendas Medievales', {'cola': 1}),
    ('esta percepción puede ser errónea', 'T', 'fantasmas'),
    ('=Sir giles, el caballero fantasmal', 'X'),
    ('Algunos fantasmas son de origen Infernal', 'B', 'fantasmas', '¿De Dónde Vienen los Fantasmas?', {'cola': 1}),
    ('Lanza (a pie): Ini +3', 'X'),
    ('El espíritu de un caballero local', 'I', 'fantasmas', 'Ideas para Relatos: Contrición', {'cola': 1, 'cabezas': []}),
    ('El reino de la Magia puede afectar', 'T', 'gigantes'),
    ('=Gigantes Primigenios', 'B', 'gigantes', 'Gigantes Primigenios', {'cab': 1}),
    ('A veces, los gigantes aparecen', 'B', 'gigantes', 'Los Gigantes en los Romances Medievales', {'cola': 1}),
    ('Mágicos. Ten en cuenta que los gigantes', 'T', 'gigantes'),
    ('=¿Cuánto Miden los Gigantes?', 'G', 'gigantes'),
    ('como para tener el número de Cualidades', 'T', 'gigantes'),
    ('=El gigante barcas', 'X'),
    ('=Gigantes Nórdicos y Trolls', 'T', 'gigantes'),
    ('=Rok, el gigante de la tormenta', 'X'),
    ('=Gigantes No Humanos', 'T', 'gigantes'),
    ('=Devotos de los Espíritus', 'T', 'devotos'),
    ('=Enjaulado en la caverna', 'I', 'gigantes', 'Ideas para Relatos: Gigantes', {'cola': 1, 'cabezas': ['Enjaulado en la caverna', 'Una sed insaciable', 'Mares tempestuosos']}),
    ('=Pacto espiritual', 'T', 'devotos'),
    ('=Lise', 'X'),
    ('Tras haber acumulado poder', 'I', 'devotos', 'Ideas para Relatos: Venganza', {'cola': 1, 'cabezas': []}),
    ('=Estirpes Mágicas', 'T', 'estirpes'),
    ('=Poder Mágico: 10+ (Aquam)', 'X'),
    ('A la alianza llegan los rumores', 'I', 'estirpes', 'Ideas para Relatos: La Mujer de la Atlántida', {'cola': 1, 'cabezas': [], 'antes': 'Caminantes Arbóreos'}),
    ('se muestran especialmente solícitos', 'T', 'estirpes'),
    ('Cuando un miembro famoso de la Orden', 'I', 'estirpes', 'Ideas para Relatos: Los Árboles Conspiran Contra Nosotros', {'cola': 1, 'cabezas': [], 'antes': 'Danzarines del Fuego'}),
    ('En la alianza se presenta un escriba', 'I', 'estirpes', 'Ideas para Relatos: Combustible para las Llamas', {'cola': 1, 'cabezas': [], 'antes': 'Dioses Olvidados'}),
    ('fueron tomados por los ángeles', 'T', 'estirpes'),
    ('Durante su estancia en un monasterio', 'I', 'estirpes', 'Ideas para Relatos: No Hay Dioses Anteriores a Mí', {'cola': 1, 'cabezas': [], 'antes': 'Guardianes del Misterio'}),
    ('Después de un suceso especialmente', 'I', 'estirpes', 'Ideas para Relatos: Gloria Robada', {'cola': 1, 'cabezas': [], 'antes': 'Hombres del Lago'}),
    ('Según dicen, el origen de los Guardianes', 'T', 'estirpes'),
    ('Una de las magae', 'I', 'estirpes', 'Ideas para Relatos: ¿Hombres o Creaciones?', {'cola': 1, 'cabezas': [], 'antes': 'Nacidos Huérfanos'}),
    ('la red que conecta las regiones', 'T', 'estirpes'),
    ('Un magus que busca un aprendiz', 'I', 'estirpes', 'Ideas para Relatos: El Aprendiz Fantasmal', {'cola': 1, 'cabezas': [], 'antes': 'Niños Perdidos'}),
    ('Forma material / forma fantasmal', 'T', 'estirpes'),
    ('Al cruzar un bosque cercano', 'I', 'estirpes', 'Ideas para Relatos: ¡Raptado!', {'cola': 1, 'cabezas': [], 'antes': 'Los Piel de Piedra'}),
    ('Al pasar por una aldea en las montañas', 'I', 'estirpes', 'Ideas para Relatos: El Monolito', {'cola': 1, 'cabezas': [], 'antes': 'El Pueblo de las Nubes'}),
    ('Según dicen, son grogs excelentes', 'T', 'estirpes'),
    ('=Humanos Transformados', 'T', 'transformados'),
    ('En un momento en el que los personajes', 'I', 'estirpes', 'Ideas para Relatos: Navega como el Viento', {'cola': 1, 'cabezas': []}),
    ('La isla de Geita', 'I', 'transformados', 'Ideas para Relatos: El Farero', {'cola': 1, 'cabezas': []}),
    ('=Hombres Ahogados', 'T', 'transformados'),
    ('Las armas de penetración, como las lanzas', 'B', 'transformados', 'Opción: Resistencia a las Armas de Penetración', {'cola': 1, 'antes': 'Animar cadáveres con magia'}),
    ('=Hombres quemados y enterrados', 'T', 'transformados'),
    ('=Poder Mágico: 9 (Corpus)', 'X'),
    ('=Fantasmas Vivientes', 'T', 'transformados'),
]

DOS = {('Ejemplos de Espíritus de', 'Lugares'), ('Cerrar las heridas de la juventud', 'impetuosa'), ('Los Gigantes en los', 'Romances Medievales'),
       ('Los Muertos sin Descanso en las', 'Leyendas Medievales'), ('Opción: Resistencia a las', 'Armas de Penetración')}

# sección: id, nombre, páginas impresas
SECCIONES = [
    ('esp', 'Los espíritus como personajes', '103-107'),
    ('tipos', 'Tipos de espíritus', '104-113'),
    ('magia', 'Espíritus y magia', '113-115'),
    ('lugares', 'Espíritus de lugares', '115-119'),
    ('fantasmas', 'Fantasmas', '120-123'),
    ('gigantes', 'Gigantes mágicos', '124-130'),
    ('devotos', 'Devotos de los espíritus', '130-132'),
    ('estirpes', 'Estirpes mágicas', '133-141'),
    ('transformados', 'Humanos transformados', '140-145'),
]

# títulos de nivel 3 (h) y nivel 4 (c)
H = {'Espíritus como Personajes', 'Poderes de los Espíritus', 'Espíritus Etéreos', 'Los Espíritus con Nombre', 'Espíritus y Magia', 'Espíritus y Magia Hermética',
     'Espíritus y Magia No Hermética', 'Ejemplos de Espíritus de Lugares', 'Fantasmas', 'Gigantes Mágicos', 'Diseñar Gigantes', 'Gigantes Nórdicos y Trolls',
     'Gigantes No Humanos', 'Devotos de los Espíritus', 'Estirpes Mágicas', 'Humanos Transformados', 'Hombres Ahogados', 'Hombres quemados y enterrados',
     'Renacidos, los Muertos que Caminan', 'Démones y Héroes', 'Fantasmas Vivientes', 'Magi en el Crepúsculo Final', 'Humanos Mágicos'}
C = {'Concepto', 'Estación y habilidades', 'Poder y cualidades', 'Florae y Fauni', 'Espíritus de los Elementos', 'Imagines, Espíritus de las Sensaciones',
     'Eidola, Espíritus de las Emociones', 'Genii Loci, Espíritus de los Lugares', 'Jinn', 'Lugra, Espíritus de la Adversidad', 'Theoi', 'Astra Planeta',
     'Magia interplanetaria', 'Los Leti', 'Otros Démones', 'Espíritus Primigenios', 'El Etna', 'Las Cataratas del Rin', 'El Desierto de al-Meraya', 'El Lago Brienz',
     'La Cueva de Aillwee', 'Personajes Fantasmas', 'Nuevas Virtudes', 'Atlantes', 'Hombres nacidos de atlantes', 'Caminantes Arbóreos', 'Danzarines del Fuego',
     'Dioses Olvidados', 'Guardianes del Misterio', 'Hombres del Lago', 'Nacidos Huérfanos', 'Niños Perdidos', 'Los Piel de Piedra', 'El Pueblo de las Nubes',
     'Personajes hombres ahogados', 'Planificar el ahogamiento', 'Diseñar renacidos', 'Luchar contra los muertos vivientes', 'Animar cadáveres con magia', 'Estación y habilidades',
     'Toques finales', 'Gigantes en el Combate'}
PODERES = {'Áncora material', 'Controlar humanos', 'Eidolon', 'Éxtasis', 'Manifestación', 'Presencia', 'Regio', 'Toque fantasmal', 'Vestir el velo corpóreo',
           'El decreto del atlante', 'Susurros de las profundidades', 'De la colina al valle', 'Unirse al bosque', 'Unirse a los hombres', 'Caminar entre los antiguos',
           'Deja que arda la hoguera', 'La resistencia del danzarín del fuego', 'Comunión entre magi', 'Percibir la verdad distante', 'Forma simulada', 'Dominar las aguas',
           'El recuerdo de las aguas', 'Forma incorpórea', 'Forma material / forma fantasmal', 'Cerrar las heridas de la juventud impetuosa', 'Cuerpo de piedra',
           'Piel de piedra', 'Navegar los vientos', 'percibir al caminante de las llamas', 'Devoto de los espíritus', 'Pacto espiritual'}
F1 = {'Devoto de los espíritus', 'Pacto espiritual'}      # su descriptor es la línea siguiente
FRASES = ('Virtud Heredada:', 'Virtudes Heredadas:', 'Defectos Heredados:')

CONT = (' de', ' o', ' y', ' del', ',', '-', ' a', ' con', ' la', ' el', ' las', ' los', ' en', ' al', ' como')


def junta(d):
    t = ''
    for x in d:
        x = x.strip()
        t = (t[:-1] + x) if t.endswith('-') and x[:1].islower() else ((t + ' ' + x) if t else x)
    return re.sub(r'\s+', ' ', t)


def parrafos(L, cabezas=()):
    """junta las líneas en párrafos; devuelve bloques"""
    cabezas = set(cabezas)
    B, i, cur = [], 0, ''
    pend = []                                   # recuadros que esperan a que acabe el párrafo
    lista = None

    def flush():
        nonlocal cur, pend
        if cur:
            B.append({'p': re.sub(r'\s+', ' ', cur).strip()})
            cur = ''
        for x in pend:
            B.append(x)
        pend = []

    def cierra_lista():
        nonlocal lista
        if lista is not None:
            B.append({'l': lista}); lista = None

    while i < len(L):
        x = L[i]
        if isinstance(x, dict):
            if cur: pend.extend(x['_bloques'])
            else: B.extend(x['_bloques'])
            i += 1; continue
        s = x.strip()
        if s == BOLO:
            flush(); item = ''
            if lista is None: lista = []
            i += 1
            while i < len(L) and not isinstance(L[i], dict) and L[i].strip() != BOLO:
                item = (item[:-1] + L[i].strip()) if item.endswith('-') and L[i].strip()[:1].islower() else (item + ' ' + L[i].strip()).strip()
                i += 1
                if item.endswith(TERMINA): break
            lista.append(re.sub(r'\s+', ' ', item)); continue
        cierra_lista()
        if s in H and (not cur):
            B.append({'h': s}); i += 1; continue
        if s in C and (not cur):
            B.append({'c': s}); i += 1; continue
        if s in cabezas and (not cur):
            B.append({'f': s}); i += 1; continue
        low = s.lower()
        if low in {p.lower() for p in PODERES} and (not cur):
            B.append({'c': s[:1].upper() + s[1:]}); i += 1
            if s in F1 or s.lower() == 'pacto espiritual':
                B.append({'n': L[i].strip()}); i += 1
            else:
                d = []
                while i < len(L):
                    d.append(L[i].strip()); i += 1
                    if d[-1].startswith('A: '): break
                B.append({'n': junta(d)})
            continue
        if s.startswith('Sin equivalente Hermético') and not cur:
            B.append({'n': s}); i += 1; continue
        if s.startswith('—') and not cur:
            t = s; i += 1
            if (t.endswith(',') or L[i].strip() == 'Obispo de Utrecht') and i < len(L):
                t += ' ' + L[i].strip(); i += 1
            B.append({'n': t}); continue
        if s == 'Virtud Heredada: Espíritu Mágico' and not cur:
            B.append({'f': s}); i += 1; continue
        if s.startswith(FRASES) and not cur:
            flush()
            t = s; i += 1
            while not t.endswith('.') and i < len(L) and not isinstance(L[i], dict):
                nx = L[i].strip()
                if t.endswith('-') and nx[:1].islower(): t = t[:-1] + nx
                else: t += ' ' + nx
                i += 1
            B.append({'n': re.sub(r'\s+', ' ', t)}); continue
        if (s.startswith('Poder Mágico') or s.startswith('Poderes Habituales')) and not cur:
            t = s; i += 1
            while i < len(L) and not isinstance(L[i], dict):
                if t.endswith(('.', ')')) and not t.endswith(CONT) and not re.search(r'\(\w[^)]*$', t):
                    if s.startswith('Poder Mágico') or not L[i].strip()[:1].islower(): break
                nx = L[i].strip()
                if not nx[:1].islower() and not t.endswith(CONT) and not t.endswith('-') and not re.search(r'\([^)]*$', t): break
                if t.endswith('-') and nx[:1].islower(): t = t[:-1] + nx
                else: t += ' ' + nx
                i += 1
            B.append({'n': re.sub(r'\s+', ' ', t)}); continue
        # fórmula de un poder: «ReMe 30 (Base 20, …): Poder Mayor (…)»
        if not cur and re.match(r'^(Cr|In|Mu|Pe|Re)(An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi)(\([A-Za-z]+\))? ?(\d|General)|^\(Técnica\)Im|^Cr\(Re\)', s):
            t = s; i += 1; tope = 0
            while tope < 6 and not (': Poder' in t.replace('- ', '') and t.count('(') == t.count(')') and not t.endswith(('-', 'Poder')) and not (i < len(L) and not isinstance(L[i], dict) and L[i].strip().startswith('('))) and i < len(L) and not isinstance(L[i], dict):
                nx = L[i].strip()
                if t.endswith('-') and nx[:1].islower(): t = t[:-1] + nx
                else: t += ' ' + nx
                i += 1; tope += 1
            B.append({'n': re.sub(r'\s+', ' ', t)}); continue
        if not cur and s.startswith(('DETERMINAR EL MÉTODO', 'NEGOCIACIÓN PARA LA')):
            t = s; i += 1
            while not re.search(r'Dificultad de (12|6 \+ Poder / 5)$', t) and i < len(L):
                t += ' ' + L[i].strip(); i += 1
            B.append({'f': re.sub(r'\s+', ' ', t)}); continue
        if cur and cur.endswith('-') and not cur.endswith(' -') and s[:1].islower():
            cur = cur[:-1] + s
        else:
            cur = (cur + ' ' + s) if cur else s
        i += 1
        sig = L[i].strip() if i < len(L) and not isinstance(L[i], dict) else ''
        if cur.endswith(TERMINA) or (cur.endswith(')') and re.match(r'^\(Base ', cur)) or (cur.endswith(':') and sig[:1].isupper() and not cur.endswith('Objetivo especial:')):
            flush()
    cierra_lista(); flush()
    return B


def cuerpo(L, cola=0, cab=0, cabezas=()):
    """el contenido de un recuadro"""
    L = L[cab:] if cab else L
    L = L[:-cola] if cola else L
    return parrafos(L, cabezas)


def tabla_gigantes(L):
    filas = []
    for l in L:
        m = re.match(r'^([+-]?\d+) ([\d.,]+ – [\d.,]+ m) (.+)$', l.strip())
        if m: filas.append([m.group(1).replace('-', '−'), m.group(2), m.group(3)])
    return filas


def main():
    L = une_lineas(leer(), DOS)
    sec = {k: [] for k, _, _ in SECCIONES}                  # sección -> líneas (y recuadros)
    ante = {}                                               # sección -> {recuadro: título antes del cual va}
    pos = 0
    # posiciones de cada corte (en orden)
    ix = []
    for c in CORTES:
        pos = busca(L, c[0], pos)
        ix.append(pos); pos += 1
    ix.append(len(L))
    actual = None
    for n, c in enumerate(CORTES):
        a, b = ix[n], ix[n + 1]
        trozo = L[a:b]
        acc = c[1]
        if acc == 'T':
            actual = c[2]; sec[actual] += trozo
        elif acc == 'X':
            pass
        elif acc in 'BI':
            ex = c[4]
            if acc == 'B':
                bl = {'caja': c[3], 'p': [p['p'] for p in cuerpo(trozo, ex.get('cola', 0), ex.get('cab', 0)) if 'p' in p]}
                if 'antes' in ex: bl['_antes'] = ex['antes']
                destino = [bl]
            else:
                destino = [{'c': c[3]}] + cuerpo(trozo, ex.get('cola', 0), 0, ex.get('cabezas', []))
                if 'antes' in ex: destino[0]['_antes'] = ex['antes']; destino[0]['_n'] = len(destino)
            if c[2] == actual: sec[actual] += [{'_bloques': destino}]
            else: sec[c[2]] += [{'_bloques': destino}]
        elif acc == 'G':
            sec[c[2]] += [{'_bloques': gigantes_caja(trozo)}]
    SEC = []
    for k, nombre, pags in SECCIONES:
        B = parrafos(sec[k])
        # recuadros con «antes»: se llevan delante del título que dicen
        for x in list(B):
            if '_antes' in x:
                t = x.pop('_antes'); n = x.pop('_n', 1)
                a = B.index(x); grupo = B[a:a + n]; del B[a:a + n]
                m = next(q for q, y in enumerate(B) if y.get('c') == t or y.get('h') == t)
                B[m:m] = grupo
        SEC.append({'id': 'c-' + k, 'n': nombre, 'pags': pags, 'bloques': B})
    json.dump({'fuente': FUENTE, 'sec': SEC}, open(SALIDA, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    for s in SEC:
        print(s['id'], len(s['bloques']), 'bloques')


def gigantes_caja(L):
    out = [{'c': '¿Cuánto miden los gigantes?'}]
    i0 = next(i for i, l in enumerate(L) if l.strip().startswith('Tamaño Altura Peso'))
    out += parrafos(L[1:i0])
    filas = tabla_gigantes(L[i0 + 1:])
    out.append({'tabla': {'t': 'Altura y peso por Tamaño', 'cab': ['Tamaño', 'Altura', 'Peso'], 'filas': filas, 'nota': ''}})
    j = next(i for i, l in enumerate(L) if l.strip() == 'El gigante más famoso de la Europa Mítica, Go-' or l.startswith('El gigante más famoso'))
    k = next(i for i, l in enumerate(L) if l.strip().startswith('Los Gigantes en el Combate'))
    out += parrafos(L[j:k])
    out.append({'c': 'Los gigantes en el combate'})
    out += parrafos(L[k + 1:])
    return out


if __name__ == '__main__':
    main()
