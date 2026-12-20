"""«Art & Academe», grupo F: capítulo VIII «Artists» y apéndices A (Who's Who in Philosophy), B (glosario) y C (bibliografía), páginas impresas 114-141
(el PDF tiene la misma numeración; la p. 128 es una lámina sin texto y la 142 la contraportada): data/aa-f.json para la página «Arte y Academia»
(js/app/saga/art-academe.js) y js/app/saga/bestiarioaaf.js con la ficha de Brogo el enano (p. 122), de la que el libro da todas las cifras.

  python -X utf8 herramientas/aa_f.py [--lista [-t]]

Lee libros/en/aa.pdf con pdftotext (herramientas/aa_f_base.py: -raw para el orden de lectura y -layout para saber qué línea empieza párrafo).
El texto es el del libro, en inglés y con sus erratas («principle ideas», «tractus», «Fransican»…); solo se arreglan los cortes de línea, los guiones de
fin de línea, las cabeceras y los pies. Los recuadros del libro van como bloque «caja» donde les toca. Las TABLAS (Commanding Beasts, Artist
Experimentation Results y los modificadores de Finding a Sponsor) se montan a mano. Texto de «Art & Academe» (Atlas Games, 2008;
© Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aa_f_base as B
from aa_f_base import pag, desde, hasta, entre, resto, parr, lista, caja, formula, secuencia, S, tabla, fusiona, RAIZ

SALIDA = os.path.join(RAIZ, 'data', 'aa-f.json')
BESTIARIO = os.path.join(RAIZ, 'js', 'app', 'saga', 'bestiarioaaf.js')
FUENTE = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games)'
B.CONSERVA.update(['best-suited', 'mid-thirteenth', 'well-heeled', 'anti-intellectual', 'side-by-side', 'life-threatening', 'one-third', 'more-skilled', 'one-time', 'purple-striped', 'vegetable-based', 'wide-brimmed', 'well-read', 'hurdy-gurdy'])

SEC = []


def seccion(id, n, pags, bloques):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': bloques})


def caja_de(L, titulo_lineas=1, **kw):
    """un recuadro cuyo título ocupa las primeras líneas"""
    t = ' '.join(x.strip() for x in L[:titulo_lineas])
    return caja(t, L[titulo_lineas:], **kw)


# ---------------------------------------------------------------------------------------------- introducción y artistas de producción
L = fusiona(desde(114, 'Chapter Eight', 'Cathedrals$'), ('Production', 'Artists'))
seccion('f-intro', 'Los artistas: introducción', '114',
        [{'n': 'Chapter Eight'}, {'h': 'Artists'}] + secuencia(S(L[2:], h=['Production Artists'])))

L = desde(114, 'Cathedrals$') + desde(115, 'section refers') + hasta(116, 'Metal Works$')
seccion('f-catedrales', 'Catedrales', '114-116',
        secuencia(S(L, h=['Cathedrals'])) + [caja_de(desde(116, 'Story Seed: A Noble Rivalry', 'Story Seed: The Dead'))])

L = desde(116, 'Metal Works$', 'Story Seed: A Noble Rivalry')
seccion('f-metal', 'Orfebrería y metales', '116',
        secuencia(S(L, h=['Metal Works'])) + [caja_de(desde(116, 'Story Seed: The Dead', 'Story Seed: Three Nails')), caja_de(desde(116, 'Story Seed: Three Nails'))])

seccion('f-pintura', 'Pintura', '117', secuencia(S(desde(117, 'Painting$', 'Vernacular Literature$'), h=['Painting'])))

L = desde(117, 'Vernacular Literature$') + hasta(118, 'Performance$')
seccion('f-literatura', 'Literatura vernácula', '117-118',
        secuencia(S(L, h=['Vernacular Literature'])) + [caja_de(desde(118, 'Story Seed: Seeking'))])

# ---------------------------------------------------------------------------------------------- artistas de actuación
L = fusiona(desde(118, 'Performance$', 'Story Seed: Seeking') + hasta(119, 'Jugglers and Acrobats$'), ('Performance', 'Artists'))
seccion('f-actuacion', 'Artistas de actuación', '118-119', secuencia(S(L, h=['Performance Artists'])))

seccion('f-malabaristas', 'Malabaristas y acróbatas', '119',
        secuencia(S(desde(119, 'Jugglers and Acrobats$', 'Animal Trainers$'), h=['Jugglers and Acrobats'], nobreak=('(Profession) Ability covers',))) + [caja_de(desde(119, 'Story Seed: Beware'), 2)])

L120 = pag(120)
Ld = desde(119, 'Animal Trainers$', 'Story Seed: Beware')
tab_bestias = tabla('Commanding Beasts: Ease Factor and Task', ['Ease Factor', 'Task'], [
    ['0', 'The animal regularly does this task (“sit,” “jump,” “lay down”)'],
    ['3', 'The task is complex (“stand up,” “prance,” “jump up a series of platforms”)'],
    ['6', 'The task is a series of complex tasks (“dance”)'],
    ['9', 'The task involves possible harm (“attack”)'],
    ['12', 'The task involves a life-threatening act (“jump through a burning hoop”)']])
seccion('f-domadores', 'Domadores de animales', '119-120',
        secuencia(S(Ld + entre(L120, 'A mundane trainer', 'Training Points Accumulated'), h=['Animal Trainers']),
                  formula(entre(L120, 'Training Points Accumulated', 'Required Number')), formula(entre(L120, 'Required Number', 'Mundane Animal Might')),
                  formula(entre(L120, 'Mundane Animal Might', 'Once the beast')),
                  S(entre(L120, 'Once the beast', 'Commanding Beasts:')), formula(entre(L120, 'Commanding Beasts:', 'Ease Factor')), tab_bestias,
                  S(entre(L120, 'Characters training animals'))))

seccion('f-autos', 'Autos sagrados (miracle plays)', '121', secuencia(S(desde(121, 'Miracle Plays$', 'Musicians$'), h=['Miracle Plays'])))

L121 = desde(121, 'Musicians$', 'Styles of Music$')
L122 = desde(122, 'rhythms and harmonies', 'Musical Instruments$')
L123 = hasta(123, 'Minstrels$')
caja_styles = caja_de(entre(pag(121), 'Styles of Music$', 'Story Seed: A Terrible Din'))
caja_din = caja_de(desde(121, 'Story Seed: A Terrible Din'))
caja_inst = caja_de(desde(122, 'Musical Instruments$', 'Brogo the Dwarf$'))
seccion('f-musicos', 'Músicos', '121-123',
        secuencia(S(L121 + L122 + L123, h=['Musicians'])) + [caja_styles, caja_inst, caja_din])

ETIQ_BROGO = ('Characteristics:', 'Size:', 'Age:', 'Decrepitude:', 'Warping Score:', 'Confidence Score:', 'Virtues and Flaws:', 'Personality Traits:', 'Reputations:',
              'Combat:', 'Dodge:', 'Soak:', 'Fatigue Levels:', 'Wound Penalties:', 'Abilities:', 'Equipment:', 'Encumbrance:', 'Appearance:',
              'Brogo was born', 'Brogo is a composer', 'Brogo can be used')
BROGO = caja_de(desde(122, 'Brogo the Dwarf$'), rompe=ETIQ_BROGO, ind=False)
seccion('f-brogo', 'Brogo el enano (trouvère)', '122', [{'n': '[Ficha en el Bestiario (reino mundano): Brogo the Dwarf, p. 122]'}])

seccion('f-juglares', 'Juglares (minstrels)', '123', secuencia(S(desde(123, 'Minstrels$', 'Creating Art$'), h=['Minstrels'])))

# ---------------------------------------------------------------------------------------------- crear arte
L123b = desde(123, 'Creating Art$')
F1 = entre(L123b, 'Aesthetic Quality:')
L124 = pag(124)
L124a = entre(L124, 'There are several', 'Time Spent Creating$')
tab_exp = tabla('Artist Experimentation Results', ['Roll', 'Result'], [['Botch', 'Disaster'], ['0–4', 'Artwork ruined'], ['5–6', 'Reputation disparaged'], ['7–8', 'No ill effects'],
                                                                      ['9–10', 'Artwork praised'], ['11+', 'Artist praised']])
DEFS_EXP = ('Disaster:', 'Artwork Ruined:', 'Reputation Disparaged:', 'No Ill Effects:', 'Artwork Praised:', 'Artist Praised:')
seccion('f-crear', 'Crear arte: la pieza', '123-124',
        secuencia(S(resto(L123b, F1), h=['Creating Art'], c=['The Piece of Artwork']), formula(F1),
                  S(entre(L124a, 'There are several', '• Virtues')),
                  lista(entre(L124a, '• Virtues like', 'Finally, a character'), ('•',)),
                  S(entre(L124a, 'Finally, a character')), tab_exp,
                  S(entre(L124, 'Disaster:'), rompe=DEFS_EXP, ind=False)))

L124t = entre(L124, 'Time Spent Creating$', 'Artist Experimentation Results')
seccion('f-tiempo', 'Tiempo dedicado a crear', '124-125',
        secuencia(S(entre(L124t, 'Time Spent Creating$', 'Season:'), h=['Time Spent Creating']),
                  lista(entre(L124t, 'Season:', 'Once the base time'), ('Season:', 'Year:', 'Decades:')),
                  S(entre(L124t, 'Once the base time') + hasta(125, 'Producers vs. Performers$'))))

L125 = pag(125)
caja_arc = caja_de(desde(125, 'Art as an Arcane Connection$'))
seccion('f-productores', 'Productores contra intérpretes', '125-126',
        secuencia(S(entre(L125, 'Producers vs. Performers$', 'Performing a Performance:'), h=['Producers vs. Performers']),
                  formula(entre(L125, 'Performing a Performance:', 'If this roll is successful')),
                  S(entre(L125, 'If this roll is successful', 'Art as an Arcane Connection$') + hasta(126, 'Pieces of Art as'))) + [caja_arc])

L126 = fusiona(pag(126), ('Pieces of Art as', 'Advancement Sources'), ('Artist', 'Reputation'))
seccion('f-avance', 'Obras como fuentes de avance', '126',
        secuencia(S(entre(L126, 'Pieces of Art as', 'Art Advancement Total:'), h=['Pieces of Art as Advancement Sources']),
                  formula(entre(L126, 'Art Advancement Total:', 'Artist Reputation'))))

seccion('f-reputacion', 'Reputación del artista', '126',
        secuencia(S(entre(L126, 'Artist Reputation', 'Aesthetic Quality greater than 3'), h=['Artist Reputation']), formula(entre(L126, 'Aesthetic Quality greater than 3', 'Other ways')),
                  S(entre(L126, 'Other ways', '• Increasing')), lista(entre(L126, '• Increasing', 'Artist Reputation can decrease'), ('•',)),
                  S(entre(L126, 'Artist Reputation can decrease', '• Losing')), lista(entre(L126, '• Losing', 'Benefits of Reputation$'), ('•',))))

seccion('f-beneficios', 'Beneficios de la reputación', '126-127, 129',
        secuencia(S(desde(126, 'Benefits of Reputation$') + hasta(127, 'Example Story Seed') + hasta(129, 'Legendary Artists$'), h=['Benefits of Reputation']))
        + [caja_de(desde(127, 'Example Story Seed'), nobreak=('supernatural patron should come from',))])

# ---------------------------------------------------------------------------------------------- artistas legendarios, musas y patronos
seccion('f-legendarios', 'Artistas legendarios', '129-130',
        secuencia(S(desde(129, 'Legendary Artists$', 'Muses$') + hasta(130, 'Sponsors:'), h=['Legendary Artists'])))

seccion('f-musas', 'Musas', '129', secuencia(S(desde(129, 'Muses$'), h=['Muses'])))

L130 = fusiona(desde(130, 'Sponsors:', 'Story Seed: An Interested'), ('Sponsors:', 'Patrons and', 'Benefactors'))
L131 = pag(131)
tab_mod = tabla('Finding a Sponsor: modifiers to the Ease Factor', ['Modifier', 'Situation'], [
    ['–3', 'Finding a benefactor'], ['+3', 'Asking a benefactor to commission a second piece'], ['+6', 'Asking a benefactor to commission additional pieces past two'],
    ['+9', 'Asking a benefactor to become a patron'], ['0', 'A sponsor with a free Social Virtue'], ['+3', 'A sponsor with a minor Social Virtue'],
    ['+6', 'A sponsor with a major Social Virtue'], ['+x', 'The sponsor’s highest business or social Reputation']])
L132 = pag(132)
seccion('f-patronos', 'Patronos y benefactores', '130-132',
        secuencia(S(L130 + entre(L131, 'flattery, praising', 'Finding a Sponsor:'), h=['Sponsors: Patrons and Benefactors'], nobreak=('flattery, praising', 'die roll against an Ease Factor')), formula(entre(L131, 'Finding a Sponsor:', 'The situations that modify')),
                  S(entre(L131, 'The situations that modify', 'M$')), tab_mod,
                  S(entre(L131, 'At the beginning of his career') + entre(L132, 'spend based on', 'Cost to Sponsor'), nobreak=('die roll against an Ease Factor of 12',)),
                  formula(entre(L132, 'Cost to Sponsor', 'This money buys')), S(entre(L132, 'This money buys', 'Art and Magic$')))
        + [caja_de(desde(130, 'Story Seed: An Interested'))])

# ---------------------------------------------------------------------------------------------- arte y magia
seccion('f-artemagia', 'Arte y magia', '132',
        secuencia(S(entre(L132, 'Art and Magic$', 'Magically Created Art'), h=['Art and Magic']), formula(entre(L132, 'Magically Created Art', 'Mundane artists cannot')),
                  S(entre(L132, 'Mundane artists cannot', 'Hermetic Spells$'))))

LH = desde(132, 'Hermetic Spells$')[1:] + hasta(133, 'The Maestro:')
NOMBRES_H = ['The Poet’s Bust', 'The Miniature of Immortality', 'Conjuring the House of God']
idx = [next(i for i, x in enumerate(LH) if x.strip() == n) for n in NOMBRES_H] + [len(LH)]
BH = [{'h': 'Hermetic Spells'}] + secuencia(S(LH[:idx[0]]))
HECHIZOS = []
for k, n in enumerate(NOMBRES_H):
    Ls = LH[idx[k] + 1: idx[k + 1]]
    nivel, rango = Ls[0].strip(), Ls[1].strip()
    j = next(i for i, x in enumerate(Ls) if x.strip().startswith('(Base'))
    desc_t = ' '.join(b['p'] for b in parr(Ls[2:j]))
    base = formula(Ls[j:])['f']
    HECHIZOS.append({'n': n, 'nivel': nivel, 'rango': rango, 'desc': desc_t, 'base': base})
    BH += [{'c': n}, {'f': nivel}, {'p': rango}, {'p': desc_t}, {'p': base}]
seccion('f-hechizos', 'Hechizos herméticos', '132-133', BH)

# ---------------------------------------------------------------------------------------------- el maestro y las Virtudes
L133 = fusiona(desde(133, 'The Maestro:', 'New Virtues$'), ('The Maestro:', 'A Mythic Companion'))
seccion('f-maestro', 'El Maestro: compañero mítico', '133', secuencia(S(L133, h=['The Maestro: A Mythic Companion'])))

NOMBRES_V = ['Artistic Renown', 'Hermetic Inclination in (Form)', 'Life-Linked Art', 'Maestro', 'Prolific Artist', 'Fickle Nature', 'Fluctuating Fortune', 'Gullible', 'Unruly Air']
TIPOS_V = ['Minor General Virtue', 'Major Supernatural Virtue', 'Special Free Virtue', 'Minor Supernatural Virtue', 'Minor Personality Flaw', 'Minor Supernatural Flaw']
LV = desde(133, 'New Virtues$') + entre(pag(134), 'Hermetic Inclination in (Form)', 'Instilling Magic')
BV = secuencia(S(LV, h=['New Virtues', 'New Flaws'], c=NOMBRES_V + TIPOS_V))
BV = [{'n': b['c']} if b.get('c') in TIPOS_V else b for b in BV]
seccion('f-virtudes', 'Nuevas Virtudes y Defectos', '133-134', BV)

LI = fusiona(desde(134, 'Instilling Magic') + pag(135), ('Instilling Magic', 'Effects in Artwork'))
ejemplo = caja_de(entre(pag(134), 'Example Creation of Magical Artwork', 'Hermetic Inclination in (Form)'))
seccion('f-instilar', 'Imbuir efectos mágicos en la obra', '134-135',
        secuencia(S(LI, h=['Instilling Magic Effects in Artwork'])) + [ejemplo])

# ---------------------------------------------------------------------------------------------- apéndice A: Who's Who in Philosophy
H_A = [('Plato (c. 429-347 BC)',), ('Aristotle (384-322 BC)',), ('Euclid (ca. 300 BC)',), ('Cicero (106-43 BC)',), ('Ptolemy (mid-third century)',)]
H_B = [('Plotinus (c. 205-270)',), ('Porphyry (c. 234-c. 305)',), ('St. Augustine of Hippo', '(354-430)'), ('Donatus (late fourth century)',),
       ('Macrobius (late fourth,', 'early fifth century)'), ('Martianus Capella', '(early fifth century)'), ('Boethius (c. 475-524)',), ('Justinian (482-565)',),
       ('Priscian (sixth century)',)]
H_C = [('Alcuin of York (c. 735-804)',), ('John Scottus Eriugena', '(c. 800-c. 877)'), ('Rhazes (al-Razi, 865-924)',), ('Gerbert of Aurillac/Pope', 'Sylvester II (c. 940-1003)'),
       ('Avicenna', '(Abu Ali Sina, 980–1037)'), ('Avicebron', '(Solomon ibn Gabirol,', 'c. 1021–c. 1058)'), ('St. Anselm (1033-1109)',)]
H_D = [('Gratian (twelfth century)',), ('Peter Abelard (1079-1142)',), ('Bernard of Chartres', '(c. 1080-1167)'), ('Bernard Silvestris (1085-1178)',),
       ('St. Bernard of Clairvaux', '(1090-1153)'), ('William of Conches', '(c.1100-c. 1150)'), ('Adelard of Bath', '(c.1080-c. 1150)')]
H_E = [('Peter Lombard', '(c. 1100-c. 1164)'), ('Averroes', '(Ibn Rushd, 1126–1198)'), ('Maimonides', '(Moshe ben Maimon,', '1135–1204)'),
       ('Robert Grosseteste', '(c. 1175 – 1253)'), ('The Bible',)]


def wp(L, hs, heads=(), normal=(), cola=None):
    """un tramo del «Who's Who»: la introducción (si la hay) y la «cola» (párrafos normales tras un título que no es de autor) con sangría de primera línea;
    las entradas de autores, con su biografía y sus obras en sangría francesa"""
    L = fusiona(L, *[t for t in hs if len(t) > 1])
    primero = next(i for i, x in enumerate(L) if x.strip() == ' '.join(hs[0]))
    fin = next((i for i, x in enumerate(L) if cola and x.strip() == cola), len(L))
    return (secuencia(S(L[:primero])) if primero else []) + secuencia(S(L[primero:fin], c=[' '.join(t) for t in hs], wp=True, cortas=True, normal=normal, nobreak=('All Quality 10',))) \
        + (secuencia(S(L[fin:], h=list(heads))) if fin < len(L) else [])


p136 = pag(136)
seccion('f-wp-a', 'Who’s Who I: Platón a Ptolomeo', '136',
        [{'n': 'Appendix A'}, {'h': 'Who’s Who in Philosophy'}] + wp(p136[2:], H_A))
seccion('f-wp-b', 'Who’s Who II: Plotino a Prisciano', '137', wp(entre(pag(137), 'Plotinus', 'Alcuin of York'), H_B))
seccion('f-wp-c', 'Who’s Who III: Alcuino a Anselmo', '137-138', wp(desde(137, 'Alcuin of York') + entre(pag(138), 'Rhazes', 'Gratian'), H_C))
seccion('f-wp-d', 'Who’s Who IV: Graciano a Adelardo', '138-139', wp(desde(138, 'Gratian') + hasta(139, 'Peter Lombard'), H_D))
seccion('f-wp-e', 'Who’s Who V: Pedro Lombardo a Grosseteste; la Biblia; filósofos futuros', '139',
        wp(desde(139, 'Peter Lombard'), H_E, heads=['Future Philosophers'], normal=('Use Aristotle’s works',), cola='Future Philosophers'))

# ---------------------------------------------------------------------------------------------- apéndices B y C
LG = pag(140)
TERMINOS = ['Artes Liberales', 'Categories', 'Commentator, The', 'Complexion', 'Contra-naturals', 'Disputatio', 'Doctor', 'Dyscrasia', 'Empirica', 'Empiricus', 'Eucrasia',
            'Experimental Philosophy', 'Formula', 'Faculties', 'License', 'Ligature', 'Medicus', 'Nations', 'Natural Magic', 'Non-naturals', 'Oath of Matriculation',
            'Philosopher, The', 'Physicus', 'Quadrivium', 'Regimen', 'Trivium', 'Universals']
G = lista(entre(LG, 'Artes Liberales:'), [t + ':' for t in TERMINOS])
GLOS = []
for t in G['l']:
    k = t.index(': ')
    GLOS.append([t[:k], t[k + 2:]])
assert [g[0] for g in GLOS] == TERMINOS, [g[0] for g in GLOS]
seccion('f-glosario', 'Apéndice B: Glosario', '140',
        [{'n': 'Appendix B'}, {'h': 'Glossary'}] + secuencia(S(entre(LG, 'This is a list', 'Artes Liberales:'))) + [tabla('Glossary', ['Term', 'Definition'], GLOS)])

LC = pag(141)
AUTORES = ['Abelson, P.', 'Baldwin, J.', 'Crosby, A.', 'Jordan, W.', 'Lee D, trans.', 'Marenbon, J.', 'Power, D. ed.', 'Rashdall, H.', 'Ridder-Symoens, H. ed.', 'Ross, L.',
           'Ross, S.', 'Schoedinger, A.', 'Stahl, W., ed.', 'Thorndyke, L.', 'Wagner, D. ed.']
BIB = lista(entre(LC, 'Abelson, P.'), AUTORES)
assert len(BIB['l']) == len(AUTORES)
seccion('f-bibliografia', 'Apéndice C: Bibliografía', '141',
        [{'n': 'Appendix C'}, {'h': 'Bibliography'}] + secuencia(S(entre(LC, 'The following books', 'Abelson, P.'))) + [BIB])


# ---------------------------------------------------------------------------------------------- la ficha de Brogo (bestiarioaaf.js)
def campo(nombre):
    t = next(x for x in BROGO['p'] if x.startswith(nombre + ':'))
    return t[len(nombre) + 1:].strip()


def partes(t, sep=','):
    out, cur, d = [], '', 0
    for ch in t:
        if ch == '(': d += 1
        if ch == ')': d -= 1
        if ch == sep and not d: out.append(cur.strip()); cur = ''
        else: cur += ch
    return out + [cur.strip()]


def num(x):
    return int(x.replace('–', '-').replace('+', '').strip())


def bestiario():
    cs = {k: num(v) for k, v in (x.split(' ') for x in partes(campo('Characteristics')))}
    orden = ['Int', 'Per', 'Pre', 'Com', 'Str', 'Sta', 'Dex', 'Qik']
    hab = []
    for x in partes(campo('Abilities')):
        m = re.match(r'^(.+?) (\d+)(?: \+ (\d+))? \((.*)\)$', x)
        hab.append({'n': m.group(1), 'v': int(m.group(2)), 'esp': m.group(4).strip() + (' (+%s)' % m.group(3) if m.group(3) else '')})
    vd = campo('Virtues and Flaws').rstrip('.')
    mm = re.match(r'Init (\S+), Attack (\S+), Defense (\S+), Damage (\S+)', campo('Dodge'))
    ata = [{'n': 'Dodge', 'ini': num(mm.group(1).rstrip(',')), 'ata': mm.group(2).rstrip(','), 'def': num(mm.group(3).rstrip(',')), 'dan': mm.group(4)}]
    i = next(k for k, y in enumerate(BROGO['p']) if y.startswith('Brogo was born'))
    notas = '\n'.join(BROGO['p'][i:])
    c = {'edad': campo('Age') + '; Decrepitude ' + campo('Decrepitude'), 'confianza': campo('Confidence Score'), 'aguante': num(campo('Soak')),
         'fatiga': campo('Fatigue Levels'), 'carga': campo('Encumbrance'), 'ataques': ata, 'habilidades': hab,
         'cualidades': 'Virtudes y Defectos: ' + vd + '. Warping Score: ' + campo('Warping Score') + '. Wound Penalties: ' + campo('Wound Penalties'),
         'rasgos': campo('Personality Traits'), 'reputaciones': campo('Reputations'), 'equipo': campo('Equipment').rstrip('.'), 'apariencia': campo('Appearance'), 'notas': notas}
    return {'id': 'aa-f-brogo', 'sec': 'personajes', 'pag': 122, 'nombre': 'Brogo the Dwarf', 'concepto': 'Trouvère; companion-level character',
            'tam': num(campo('Size')), 'car': [cs[k] for k in orden], 'c': c}


def bestiario_js():
    e = bestiario()
    J = lambda v: json.dumps(v, ensure_ascii=False)
    c = e['c']
    car = 'C(' + ', '.join(str(x) for x in e['car']) + ')'
    L = ['/* Ficha de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), grupo F (cap. VIII, p. 122), para añadirla a la saga desde el Bestiario',
         '   (bestiarioasist.js): Brogo el enano, trouvère y personaje de nivel compañero. Es una entrada como las de bestiarioprovenza.js, { id, sec, pag, reino, nombre,',
         '   concepto, tam, car, c }; el texto de la ficha es el del libro, literal y en inglés (Virtudes y Defectos, Habilidades, equipo, apariencia y su historia, en',
         '   «notas»); solo las etiquetas del Bestiario salen en español. Lo genera herramientas/aa_f.py a partir de libros/en/aa.pdf. */',
         '',
         "const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });",
         '',
         "export const AAF_LIBRO = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), ficha literal en inglés';",
         'export const AAF_SECS = [',
         '  ["personajes", "Personajes", "Capítulo VIII, p. 122: Brogo el enano, trouvère (personaje de nivel compañero)."],',
         '];', '',
         'export const AAF = [',
         '  { id: %s, sec: %s, pag: %d, reino: \'\', nombre: %s, concepto: %s, tam: %d, car: %s,' % (J(e['id']), J(e['sec']), e['pag'], J(e['nombre']), J(e['concepto']), e['tam'], car),
         '    c: { reino: \'\', poder: 0, forma: "", animal: false, edad: %s, confianza: %s, aguante: %d, fatiga: %s, carga: %s,' % (J(c['edad']), J(c['confianza']), c['aguante'], J(c['fatiga']), J(c['carga'])),
         '      ataques: ' + J(c['ataques']) + ',',
         '      habilidades: ' + J(c['habilidades']) + ',',
         '      poderes: [],',
         '      cualidades: %s, rasgos: %s, reputaciones: %s, equipo: %s, vis: "",' % (J(c['cualidades']), J(c['rasgos']), J(c['reputaciones']), J(c['equipo'])),
         '      apariencia: %s,' % J(c['apariencia']),
         '      notas: %s } },' % J(c['notas']),
         '];', '']
    return '\r\n'.join(L)


if __name__ == '__main__':
    if '--lista' in sys.argv:
        for s in SEC:
            print('=====', s['id'], '|', s['n'], '|', s['pags'], len(s['bloques']))
            for b in s['bloques']:
                k = list(b)[0]; v = b[k]
                print(' ', k, '|', (v if isinstance(v, str) else json.dumps(v, ensure_ascii=False))[:3000 if '-t' in sys.argv else 100])
        print('\n'.join(B.GUIONES)); print('--- UNIONES'); print('\n'.join(map(str, B.UNIONES)))
    else:
        with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
            json.dump({'fuente': FUENTE, 'sec': SEC}, f, ensure_ascii=False, indent=1)
        print('escrito', SALIDA, len(SEC), 'pestañas', sum(len(s['bloques']) for s in SEC), 'bloques')
        with open(BESTIARIO, 'w', encoding='utf8', newline='') as f:
            f.write(bestiario_js())
        print('escrito', BESTIARIO)
