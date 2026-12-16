"""«Lords of Men», suplemento «Arms & Armor» (impreso pp. 136-142; PDF = impreso): data/lom-f.json y js/app/saga/equipolom.js.

  python -X utf8 herramientas/lom_f.py [--lista]

Lee libros/en/lom.pdf con pdftotext -raw (el orden de lectura limpio), página a página. El texto es el del libro, en inglés y con sus erratas
(«Strengh», «Weapons Table»…); solo se arreglan los cortes de línea, los guiones de fin de línea y las cabeceras. Las TABLAS (armas cuerpo a cuerpo,
armas de proyectil, armaduras, yelmos, diseño complejo) se montan a mano fila a fila, comprobadas columna a columna con pdftotext -table: las
cifras van tal cual (incluidos los dos valores raros de la tabla de proyectiles: «Axe, Throwing» con Atk 0 / Dfn 2 y «Rock, sharpened» con
Atk 0 / Dfn 1). La p. 143 es la contraportada: no se toma.
También escribe js/app/saga/equipolom.js: las armas y armaduras del libro en el formato de js/app/saga/equipo.js, para que el integrador las enlace.
Texto de «Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'lom.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'lom-f.json')
EQUIPO = os.path.join(RAIZ, 'js', 'app', 'saga', 'equipolom.js')
EQUIPO_VIEJO = os.path.join(RAIZ, 'js', 'app', 'saga', 'equipo.js')
FUENTE = '«Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)'
NUMEROS = ('late', 'semi', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten')
GUIONES = []

def pagina(n):
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-raw', '-f', str(n), '-l', str(n), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    L = [l.strip() for l in t.replace('\x0c', '').split('\n') if l.strip()]
    return [l for l in L if not re.fullmatch(r'\d{3}', l) and l != 'Lords of Men' and l != '•']

def desde(L, ini, fin=None):
    """las líneas desde la que empieza por `ini` hasta la que empieza por `fin` (sin ella)"""
    def casa(l, m): return l == m[:-1] if m.endswith('$') else l.startswith(m)   # «$» al final: la línea entera
    a = next(i for i, l in enumerate(L) if casa(l, ini))
    b = next((i for i, l in enumerate(L) if i > a and casa(l, fin)), len(L)) if fin else len(L)
    return L[a:b]

def flujo(L):
    """une las líneas en un solo texto: quita el guion de fin de línea (salvo «one-», «three-»… y «late-» + palabra con guion)"""
    cur = ''
    for l in L:
        if not cur: cur = l; continue
        if cur.endswith('-') and l[:1].islower() and not cur.endswith(' -'):
            pal = re.search(r'([A-Za-z]+)-$', cur)
            conserva = pal and pal.group(1).lower() in NUMEROS
            GUIONES.append(('conserva ' if conserva else 'quita    ') + cur[-14:] + ' | ' + l[:14])
            cur = cur + l if conserva else cur[:-1] + l
        else:
            cur = cur + ' ' + l
    return re.sub(r'\s+', ' ', cur).replace(' a d .', ' AD.').strip()   # «AD» sale en versalitas

def trocea(texto, marcas):
    """parte el texto en bloques: (clave, marca): h/c consumen la marca y la usan de título; p/f/n/li van desde la marca hasta la siguiente"""
    pos, ini = [], 0
    for k, m in marcas:
        i = texto.find(m, ini)
        if i < 0: raise SystemExit('no encuentro la marca: ' + m)
        pos.append((i, k, m)); ini = i + len(m)
    if texto[:pos[0][0]].strip(): raise SystemExit('sobra texto antes de ' + pos[0][2] + ': ' + texto[:pos[0][0]][:80])
    B = []
    for j, (i, k, m) in enumerate(pos):
        fin = pos[j + 1][0] if j + 1 < len(pos) else len(texto)
        cuerpo = texto[i:fin].strip()
        if k in ('h', 'c'):
            if cuerpo != m: raise SystemExit('el título no cabe justo: ' + cuerpo[:80])
            B.append({k: m})
        elif k == 'li':
            if B and 'l' in B[-1]: B[-1]['l'].append(cuerpo)
            else: B.append({'l': [cuerpo]})
        else:
            B.append({k: cuerpo})
    return B

# ---------------------------------------------------------------------------------------------- tablas (a mano)
MELEE_CAB = ['Item', 'Ability', 'Init', 'Atk', 'Dfn', 'Dam', 'Str', 'Load', 'Cost', 'Avail', 'Types', 'Damage Levels', 'Notes']
MELEE = [
    ['Unarmed', 'Brawl', '0', '0', '0', '0', 'n/a', 'n/a', 'n/a', 'All', 'C', 'n/a', ''],
    ['Kick', 'Brawl', '–1', '0', '–1', '3', 'n/a', 'n/a', 'n/a', 'All', 'C', 'n/a', ''],
    ['Gauntlet', 'Brawl', '0', '0', '1', '2', '–3', '0', 'Inexp.', 'All', 'C', '2', ''],
    ['Bludgeon', 'Brawl', '0', '2', '0', '2', '–2', '1', 'Inexp.', 'All', 'C', '1', ''],
    ['Dagger', 'Brawl', '0', '2', '0', '3', '–3', '0', 'Inexp.', 'All', 'P,S', '2', ''],
    ['Knife', 'Brawl', '0', '1', '0', '2', '–6', '0', 'Inexp.', 'All', 'P,S', '2', ''],
    ['Axe', 'Single', '1', '4', '0', '6', '0', '1', 'Std.', 'All', 'S', '2', ''],
    ['Club', 'Single', '1', '2', '1', '3', '–2', '1', 'Inexp.', 'All', 'C', '1', ''],
    ['Dueling Stick, Short', 'Single', '2', '4', '1', '2', '–2', '1', 'Inexp.', 'Ancient', 'C', '2', 'Ancient Magic, page 95'],
    ['Falchion', 'Single', '1', '4', '1', '4', '0', '1', 'Std.', 'Late', 'S', '2', ''],
    ['Hatchet', 'Single', '0', '3', '0', '4', '–2', '1', 'Inexp.', 'All', 'S', '2', ''],
    ['Lance', 'Single', '2', '4', '0', '5', '0', '2', 'Std.', 'High', 'P', '1', ''],
    ['Mace', 'Single', '1', '3', '0', '8', '0', '2', 'Std.', 'All', 'C', '2', ''],
    ['Mace and Chain', 'Single', '2', '3', '0', '7', '0', '2', 'Std.', 'Early', 'C', '2', ''],
    ['Net*', 'Single', '–1', '2', '2', '0', '–1', '3', 'Std.', 'Ancient', 'S', '2', 'Guardians of the Forest, page 134'],
    ['Spear', 'Single', '2', '2', '0', '5', '–1', '1', 'Inexp.', 'All', 'P', '1', ''],
    ['Sword, Short', 'Single', '1', '3', '1', '5', '–1', '1', 'Std.', 'All', 'P,S', '2', ''],
    ['Sword, Long**', 'Single', '2', '4', '1', '6', '0', '1', 'Exp.', 'All', 'S,P', '2', ''],
    ['Shield, Buckler', 'Single', 'n/a', 'n/a', '1', 'n/a', '–2', '1', 'Std.', 'High', 'n/a', '2', ''],
    ['Shield, Round', 'Single', 'n/a', 'n/a', '2', 'n/a', '–1', '2', 'Inexp.', 'All', 'n/a', '1', ''],
    ['Shield, Heater', 'Single', 'n/a', 'n/a', '3', 'n/a', '0', '2', 'Std.', 'High', 'n/a', '2', ''],
    ['Shield, Infantry', 'Single', 'n/a', 'n/a', '4', 'n/a', '0', '3', 'Std.', 'Ancient', 'n/a', '2', 'New'],
    ['Trident', 'Single', '3', '3', '3', '5', '1', '3', 'Exp.', 'Ancient', 'P', '2', 'Guardians of the Forest, page 134'],
    ['Whip*', 'Single', '2', '1', '1', '–3', '–2', '2', 'Inexp.', 'All', 'C, S', '1', 'New'],
    ['Cudgel', 'Great', '1', '4', '1', '7', '1', '2', 'Inexp.', 'All', 'C', '2', ''],
    ['Farm Implement', 'Great', '1', '3', '1', '5', '0', '2', 'Inexp.', 'All', 'P,S', '1', ''],
    ['Flail', 'Great', '1', '3', '1', '8', '0', '2', 'Inexp.', 'All', 'C', '2', ''],
    ['Halberd***', 'Great', '2', '4', '1', '10', '1', '2', 'Std.', 'Late', 'S, P', '2', ''],
    ['Pole Arm***', 'Great', '3', '4', '1', '8', '0', '2', 'Std.', 'High', 'S,P', '2', ''],
    ['Pole Axe', 'Great', '1', '5', '0', '11', '1', '2', 'Std.', 'All', 'S', '2', ''],
    ['Spear, Long', 'Great', '3', '3', '1', '7', '0', '3', 'Inexp.', 'All', 'P', '1', 'Includes boar spear, Lion & Lily, page 120'],
    ['Sword, Great', 'Great', '2', '5', '2', '9', '1', '2', 'Exp.', 'Late', 'S,P', '2', ''],
    ['Staff', 'Great', '2', '3', '3', '2', '–1', '2', 'Inexp.', 'Early', 'C', '2', ''],
    ['Warhammer', 'Great', '0', '6', '0', '12', '2', '3', 'Inexp.', 'All', 'C', '2', ''],
]
MELEE_NOTA = ('* A net or whip may be used to trip, grapple, or disarm using wielder’s Single Weapon + Weapon Attack Bonus in lieu of Brawl. '
              '** There are several variations on the long sword, including the late Roman spatha (Houses of Hermes: True Lineages, page 127) and the Mongol saber '
              '(Ancient Magic, page 17). *** A halberd or pole arm may be used to unseat a rider.')
MISSILE_CAB = ['Item', 'Ability', 'Init', 'Atk', 'Dfn', 'Dam', 'Range', 'Str', 'Load', 'Cost', 'Avail', 'Types', 'Damage Levels', 'Notes']
MISSILE = [
    ['Axe, Throwing', 'Thrown', '0', '0', '2', '6', '5', '0', '1', 'Std.', 'All', 'S', '2', ''],
    ['Javelin', 'Thrown', '0', '2', '0', '5', '10', '0', '1', 'Std.', 'All', 'P', '2', ''],
    ['Knife', 'Thrown', '0', '1', '0', '2', '5', '–2', '0', 'Inexp.', 'All', 'P', '2', ''],
    ['Sling', 'Thrown', '–3', '1', '0', '4', '20', '–3', '0', 'Inexp.', 'All', 'P', '1', ''],
    ['Rock, sharpened', 'Thrown', '0', '0', '1', '3', '5', '–1', '1', 'Inexp.', 'Ancient', 'C, S', '1', 'Ancient Magic, page 17'],
    ['Stone', 'Thrown', '0', '1', '0', '2', '5', '–1', '1', 'Inexp.', 'All', 'C', 'n/a', ''],
    ['Bow', 'Bow', '–1', '3', '0', '6', '15', '–1', '1', 'Std.', 'All', 'P', '2', ''],
    ['Bow, Composite', 'Bow', '–2', '4', '0', '7', '30', '2', '2', 'Exp.', 'All', 'P', '2', 'Ancient Magic, page 17'],
    ['Bow, Horse', 'Bow', '–2', '5', '0', '8', '15', '2', '2', 'Exp.', 'All', 'P', '2', 'Ancient Magic, page 17'],
    ['Bow, Long', 'Bow', '–2', '4', '0', '8', '30', '2', '2', 'Exp.', 'Late', 'P', '2', ''],
    ['Crossbow', 'Crossbow', '5', '5', '0', '8*', '25', '1', '2', 'Exp.', 'High', 'P', '2', 'Replaces Covenants page 18'],
    ['Arbalest', 'Crossbow', '5', '5', '0', '10*', '30', '–1', '3', 'Exp.', 'High', 'P', '2', 'New'],
    ['Arbalest, heavy', 'Crossbow', '5', '5', '0', '12*', '35', '1', '2', 'Exp.', 'Late', 'P', '2', 'New'],
]
CUERPOS_CAB = ['Armor', 'Cuirass/Jerkin Prot', 'Cuirass/Jerkin Load', 'Haubergeon Prot', 'Haubergeon Load', 'Hauberk Prot', 'Hauberk Load', 'Full* Prot', 'Full* Load']
CUERPOS = [
    ['Padded', '+1', '1.5', '+1', '1.5', '+1', '1.5', '+1', '1.5'],
    ['Boiled Leather', '+2', '3', 'n/a', 'n/a', 'n/a', 'n/a', '+3', '4.5'],
    ['Reinforced', '+2', '2', '+2.5', '2.5', '+3', '3', '+3.5', '3.5'],
    ['Rigid Scale', '+2', '2', '+2.5', '2.5', '+3.5', '3.5', '+4.5', '4.5'],
    ['Metal Scale', '+3', '3', '+4', '4', '+5', '5', '+6', '6'],
    ['Mail', '+3', '1.5', '+4', '2', '+5', '2.5', '+7', '3.5'],
    ['Plate', '+3', '3', 'n/a', 'n/a', 'n/a', 'n/a', '+12', '6'],
    ['Plate and Mail', '+4', '2', '+6', '3', '+8', '4', '+10', '5'],
]
SURCOATS = [['Gambeson', '+1', '1.5', 'Inexpensive'], ['Coat of Plates', '+2', '2', 'Expensive'], ['Boiled-leather greaves*', '+1', '+1', 'Inexpensive'],
            ['Plate jambes*', '+1', '1', 'Expensive'], ['Plate-and-mail jambes*', '+2', '0.5', 'Expensive']]
YELMOS = [['Cap, Iron', '0', '0', '0', 'Inexpensive'], ['Coif/Camail', '+0.5', '0', '0', 'Expensive'], ['Helmet, Open', '+1', '1', '–1', 'Standard'],
          ['Helm', '+2', '2', '–3', 'Expensive'], ['Bascinet', '+2', '1', '–1', 'Expensive (late medieval only)']]
COMPLEJA = [['Padded', '1', '0', '0', '0', '0', '1.5'], ['Boiled leather', '2', '0.5', '0.5', '0', '0', '1.5'], ['Reinforced', '2', '0.5', '0.5', '0.5', '0', '1'],
            ['Rigid scale', '2', '1', '0.5', '0.5', '0.5', '1'], ['Metal scale', '3', '1', '0.5', '1', '0.5', '1'], ['Mail', '3', '1', '1', '1', '1', '0.5'],
            ['Plate', '3', '1', '1', '0.5', '0.5', '1'], ['Plate and mail', '4', '2', '1', '2', '1', '0.5']]

# ---------------------------------------------------------------------------------------------- pestañas
def build():
    p136, p138, p139, p141, p142 = pagina(136), pagina(138), pagina(139), pagina(141), pagina(142)
    SEC = []

    # ---- reglas nuevas de armas (136-138)
    L = desde(p136, 'This supplement includes')
    L = L + desde(p138, '–1 Attack penalty', 'Option: The Clash')
    B = [{'h': 'Supplement: Arms & Armor'}]
    B += trocea(flujo(L), [
        ('p', 'This supplement includes'), ('p', 'Arms and armor are the tools'),
        ('h', 'Equipment Availability'), ('p', 'It may be useful to troupes'),
        ('li', 'The ancient period'), ('li', 'The early medieval period'), ('li', 'The high period'), ('li', 'The late medieval period'),
        ('p', 'A few weapons have regional'), ('p', 'We give statistics'),
        ('h', 'Quality of Arms and Armor'), ('p', 'City & Guild gives rules'),
        ('li', 'Shoddy items break easily'), ('li', 'Superior armor grants'), ('li', 'Excellent quality items'),
        ('h', 'New Weapon Rules'), ('p', 'For clarity, weapons are categorized'),
        ('c', 'Primitive and Blunted Weapons'), ('p', 'Stone weapons do less damage'), ('p', 'Slashing and piercing weapons'),
        ('c', 'Option: Try Using the Other End'), ('p', 'Several weapons, such as swords'), ('p', 'As an optional rule')])
    SEC.append({'id': 'f-reglas', 'n': 'Disponibilidad, calidad y reglas nuevas', 'pags': '136-138', 'bloques': B})

    # ---- armas cuerpo a cuerpo (137 + 139)
    L = desde(p139, 'Melee Weapon', 'Expanded')
    B = [{'tabla': {'t': 'Melee Weapon Table', 'cab': MELEE_CAB, 'filas': MELEE, 'nota': MELEE_NOTA}}]
    B += trocea(flujo(L), [
        ('h', 'Melee Weapon Descriptions'),
        ('p', 'Falchion: A heavy'), ('p', 'Halberd: Similar'), ('p', 'Net: A net may'), ('p', 'Rock, Sharpened: A very'),
        ('p', 'Shield, Infantry: A large'), ('p', 'Sword, Bastard: A large'), ('p', 'Whip: A whip')])
    SEC.append({'id': 'f-cuerpo', 'n': 'Armas cuerpo a cuerpo', 'pags': '137, 139', 'bloques': B})

    # ---- armas de proyectil y ballestas (138 + 139)
    L1 = desde(p138, 'Using Crossbows', 'Missile Weapon Table')
    L2 = desde(p139, 'Missile Weapon', 'Melee Weapon')
    B = [{'tabla': {'t': 'Missile Weapon Table', 'cab': MISSILE_CAB, 'filas': MISSILE, 'nota': ''}}]
    B += trocea(flujo(L1), [
        ('h', 'Using Crossbows'), ('p', 'Crossbows were introduced'), ('p', 'Crossbows are easy to use'), ('p', 'The user’s Strength'),
        ('p', 'Spanning a crossbow'), ('p', 'If you are using the Ready Missiles')])
    B += trocea(flujo(L2), [
        ('h', 'Missile Weapon Descriptions'),
        ('p', 'Arbalest: An arbalest'), ('p', 'Arbalest, Heavy: A powerful'), ('p', 'Crossbow: To span'), ('p', 'Bow: This is'),
        ('p', 'Bow, Composite: This weapon'), ('p', 'Bow, Horse: A compact'), ('p', 'Bow, Long: Historically')])
    SEC.append({'id': 'f-proyectil', 'n': 'Armas de proyectil y ballestas', 'pags': '138-139', 'bloques': B})

    # ---- clave de las tablas (139)
    L = desde(p139, 'Weapon Table Key')
    B = trocea(flujo(L), [
        ('h', 'Weapon Table Key'), ('p', 'The melee and missile weapons'),
        ('li', 'Ability refers'), ('li', 'Init is'), ('li', 'Atk is'), ('li', 'Dfn is'), ('li', 'Dam is'), ('li', 'Range is'), ('li', 'Str is'),
        ('li', 'Load is'), ('li', 'Cost states'), ('li', 'Avail gives'), ('li', 'Types lists'), ('li', 'Damage Levels indicate')])
    SEC.append({'id': 'f-clave', 'n': 'Clave de las tablas de armas', 'pags': '139', 'bloques': B})

    # ---- Clash of Weapons (138)
    L = desde(p138, 'Option: The Clash', 'Using Crossbows')
    B = trocea(flujo(L), [
        ('h', 'Option: The Clash of Weapons'), ('p', 'In battle, weapons'), ('p', 'Check for weapon breakage'), ('p', 'To determine whose weapon'),
        ('f', 'Weapon Breakage: stress die +'), ('p', 'If the check fails'), ('p', 'For improvised weapons'), ('p', 'City & Guild discusses')])
    SEC.append({'id': 'f-clash', 'n': 'Choque de armas (rotura)', 'pags': '138', 'bloques': B})

    # ---- materiales y prendas (139 + 141)
    L = desde(p139, 'Expanded', 'Weapon Table Key') + desde(p141, 'ancient period', 'Glossary of$')
    B = trocea(flujo(L), [
        ('h', 'Expanded Armor Rules'), ('p', 'The Ars Magica Fifth Edition rulebook'),
        ('c', 'Armor Materials'), ('p', 'The following categories expand'),
        ('c', 'Inexpensive Materials'), ('li', 'Padded armor is'), ('li', 'Boiled leather is'),
        ('c', 'Standard Materials'), ('li', 'Reinforced armor is'), ('li', 'Rigid scale includes'), ('li', 'Metal scale includes'),
        ('c', 'Expensive Materials'), ('li', 'Mail is the term'), ('li', 'Plate armor is made'), ('li', 'Plate and mail is'),
        ('c', 'Armor Outfittings'), ('p', 'These rules separate armor'), ('p', 'The Expanded Armor Table lists'), ('p', 'The Expanded Armor Table shows'),
        ('p', 'Some combinations of material'),
        ('c', 'Option: Penalty for Fighting Without a Helmet'), ('p', 'As one can see'), ('p', 'The converse also holds')])
    SEC.append({'id': 'f-materiales', 'n': 'Materiales y prendas de armadura', 'pags': '139-141', 'bloques': B})

    # ---- tabla ampliada (140)
    p140 = pagina(140)
    intro = flujo(desde(p140, 'Add together', 'Body Armors'))
    B = [{'h': 'Expanded Armor Table'}, {'p': intro},
         {'tabla': {'t': 'Body Armors', 'cab': CUERPOS_CAB, 'filas': CUERPOS, 'nota': '* Greaves are already included in the full armor listed; don’t add them again.'}},
         {'tabla': {'t': 'Surcoats and Greaves', 'cab': ['Surcoat and Greaves', 'Prot', 'Load', 'Cost'], 'filas': SURCOATS,
                    'nota': '* Greaves and jambes are already included in the full armor listed; don’t add them again.'}},
         {'tabla': {'t': 'Helmets', 'cab': ['Helmet', 'Prot', 'Load', 'Perception Penalty', 'Cost'], 'filas': YELMOS, 'nota': ''}}]
    SEC.append({'id': 'f-tabla-armaduras', 'n': 'Tabla ampliada de armaduras', 'pags': '140', 'bloques': B})

    # ---- glosario (141)
    L = desde(p141, 'Glossary of$')
    marcas = [('h', 'Glossary of Armor Terms')]
    for t in ['Ailettes:', 'Aketon:', 'Bascinet:', 'Brigandine:', 'Cap-a-pie:', 'Cap, Iron:', 'Camail:', 'Chapel de fer:', 'Chausses:', 'Coat of Plates:', 'Coif:',
              'Cuirass:', 'Cuirboulli:', 'Fauld:', 'Gambeson:', 'Gauntlet:', 'Gorget:', 'Greaves:', 'Hauberk:', 'Haubergeon:', 'Helmet, Open:', 'Helm:', 'Jack:',
              'Jambes:', 'Jerkin:', 'Kettle Hat:', 'Lamellar:', 'Lorica Hamata:', 'Lorica Segmentata:', 'Poleyns:', 'Ring Armor:', 'Sabaton:', 'Sallet:',
              'Scale Armor:', 'Vambraces:']:
        marcas.append(('li', t))
    SEC.append({'id': 'f-glosario', 'n': 'Glosario de armaduras', 'pags': '141', 'bloques': trocea(flujo(L), marcas)})

    # ---- diseño complejo (142)
    L = desde(p142, 'Option: Complex', 'Complex Armor Design Table')
    B = trocea(flujo(L), [('h', 'Option: Complex Armor Design'), ('p', 'These optional rules allow'), ('p', 'First, make a list'), ('p', 'The reason some entries')])
    B.append({'tabla': {'t': 'Complex Armor Design Table', 'cab': ['Type', 'Torso', 'Hips and Thighs', 'Shins', 'Upper Arms', 'Forearms', 'Load Factor'], 'filas': COMPLEJA, 'nota': ''}})
    SEC.append({'id': 'f-compleja', 'n': 'Diseño complejo de armaduras', 'pags': '142', 'bloques': B})
    return SEC

# ---------------------------------------------------------------------------------------------- equipolom.js
HAB = {'Brawl': 'Pelea', 'Single': 'Un arma', 'Great': 'Arma grande', 'Bow': 'Arco', 'Thrown': 'Arrojadiza', 'Crossbow': 'Ballesta'}
COSTE = {'Inexp.': 'Barato', 'Std.': 'Estándar', 'Exp.': 'Caro', 'n/a': ''}
EPOCA = {'All': 'Todas', 'Ancient': 'Antigua', 'Early': 'Alta Edad Media', 'High': 'Plena Edad Media', 'Late': 'Baja Edad Media'}

def num(x):
    x = x.replace('–', '-').rstrip('*')
    return None if x in ('n/a', '') else (float(x) if '.' in x else int(x))

def js(v):
    return 'null' if v is None else json.dumps(v, ensure_ascii=False)

def equipo_js():
    viejo = open(EQUIPO_VIEJO, encoding='utf8').read()
    filas_viejas = re.findall(r"\['([^']+)', '(Pelea|Un arma|Arma grande|Arco|Arrojadiza)', (-?\d+), (-?\d+), (-?\d+), (-?\d+), '(\d*)', (-?\d+|null), (\d+), '([^']*)'\]", viejo)
    equiv = {}
    out = []
    for fila in MELEE + MISSILE:
        miss = len(fila) == 14
        n = fila[0].rstrip('*')
        if miss: it, ab, ini, atk, dfn, dam, rng, fue, car, cos, av, ty, niv, nt = fila
        else: it, ab, ini, atk, dfn, dam, fue, car, cos, av, ty, niv, nt = fila; rng = ''
        if ab == 'Brawl' and dam == 'n/a': pass
        row = [n, HAB[ab], num(ini), num(atk), num(dfn), num(dam), rng, num(fue), num(car), COSTE[cos], ty.replace(' ', ''), EPOCA[av], num(niv)]
        out.append(row)
        for v in filas_viejas:
            if (v[1], int(v[2]), int(v[3]), int(v[4]), int(v[5])) == (HAB[ab], row[2], row[3], row[4], row[5]) and (v[7] == 'null' and row[7] is None or v[7] != 'null' and int(v[7]) == row[7]):
                equiv[n] = v[0]
    L = ['/* Armas y armaduras de «Lords of Men» (suplemento «Arms & Armor», pp. 136-142) en el formato de js/app/saga/equipo.js.',
         '   Lo genera herramientas/lom_f.py a partir de las mismas tablas que data/lom-f.json: no se edita a mano.',
         '   ARMAS_LOM: [nombre del libro, Habilidad (Pelea, Un arma, Arma grande, Arco, Arrojadiza o Ballesta), Iniciativa, Ataque, Defensa, Daño, alcance (pasos),',
         '   Fuerza mínima, carga, coste, tipos de daño (C aplastar, P perforar, S cortar), época de disponibilidad, niveles de daño]; null = «n/a» del libro.',
         '   Los escudos (Shield, …) van en la misma lista con Ataque, Iniciativa y Daño en null. EQUIV: nombre del libro → fila de ARMAS de equipo.js con las',
         '   mismas cifras (donde las hay). */',
         'export const ARMAS_LOM = [']
    L += ['  ' + js(r) + ',' for r in out]
    L += ['];', '', "// [material, Cuirass/Jerkin: Protección, Carga, Haubergeon: Protección, Carga, Hauberk: Protección, Carga, Full: Protección, Carga] (null = «n/a»; pp. 140)",
          'export const ARMADURAS_LOM = [']
    for f in CUERPOS: L.append('  ' + js([f[0]] + [num(x) for x in f[1:]]) + ',')
    L += ['];', '', '// [prenda: surcoat o grebas, Protección, Carga, coste] (pp. 140)', 'export const SURCOATS_LOM = [']
    for f in SURCOATS: L.append('  ' + js([f[0].rstrip('*'), num(f[1]), num(f[2]), f[3]]) + ',')
    L += ['];', '', '// [yelmo, Protección, Carga, penalización de Percepción, coste] (pp. 140)', 'export const YELMOS_LOM = [']
    for f in YELMOS: L.append('  ' + js([f[0], num(f[1]), num(f[2]), num(f[3]), f[4]]) + ',')
    L += ['];', '', 'export const EQUIV = ' + js(equiv) + ';', '']
    return '\r\n'.join(L), equiv

if __name__ == '__main__':
    SEC = build()
    if '--lista' in sys.argv:
        for s in SEC:
            print('=====', s['id'], len(s['bloques']))
            for b in s['bloques']:
                k = list(b)[0]; v = b[k]
                print(' ', k, '|', (v if isinstance(v, str) else json.dumps(v, ensure_ascii=False))[:2000 if '-t' in sys.argv else 110])
        print('\n'.join(GUIONES))
    else:
        with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
            json.dump({'fuente': FUENTE, 'sec': SEC}, f, ensure_ascii=False, indent=1)
        print('escrito', SALIDA, sum(len(s['bloques']) for s in SEC), 'bloques')
        txt, equiv = equipo_js()
        with open(EQUIPO, 'w', encoding='utf8', newline='') as f: f.write(txt)
        print('escrito', EQUIPO, len(equiv), 'equivalencias con equipo.js')
