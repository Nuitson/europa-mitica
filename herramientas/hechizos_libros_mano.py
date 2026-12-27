# -*- coding: utf-8 -*-
"""Lo que hechizos_libros.py no puede sacar solo del PDF: textos partidos por un recuadro o por el cambio de página, tablas y hechizos que el libro da
en una línea dentro de una ficha. Todo copiado literal del libro."""


def sigue(quita, pon):
    """acaba el texto que se corta en «quita» con «pon»"""
    return lambda t: (t[:-len(quita)] if quita and t.endswith(quita) else t) + pon


def tabla(ini, fin, filas):
    """lo que va de ini a fin (sin él; '' = hasta el final), en filas"""
    def f(t):
        i = t.index(ini); j = t.index(fin, i) if fin else len(t)
        return t[:i].rstrip() + '\n' + '\n'.join(filas) + ('\n' + t[j:] if fin else '')
    return f


COMPLETA = {
    'Tire the Bounding Stag': sigue('', '.'), 'Tire the Strident Destrier': sigue('', '.'), 'The Wound that Wails': sigue('', '.'),
    'Touch of the Wild': sigue('domesti-', 'domestication, if any. In general the animal grows larger (although does not usually gain a point of Size), its hair grows longer and any horns, teeth and claws available as weapons become more vicious. The animal often loses its domestic coloration, becoming plain brown or brindled grey. Note that in Mythic Europe dogs are not domesticated wolves, and cows were not bred from the primeval aurochs — animals were created in the state in which they are found. Yet all are familiar with the process of a beast becoming feral if abandoned by man, and that is what this spell does. Marcus did not gain any breakthrough from this spell.'),
    'Follower’s Bane': sigue('', ' walk, let alone chase someone.'),
    'Unmake This Cloth': lambda t: t.replace('A Dexterity + Finesse', 'The item is reduced to discrete piles of thread. A Dexterity + Finesse', 1) if 'discrete piles' not in t else t,
    'Possess the Living Host': lambda t: t.rsplit(' Charm Against', 1)[0] + ' Charm Against Putrefaction, CrCo 10, is also recommended.',
    'Let This Fire Sing You to Sleep': sigue('', '\nSize of Fire — Equivalent Sound\nA candle flame — A whisper\nA burning torch — A conversation\nA campfire — A song or heated discussion\nThis spell has the side effect of reducing the intensity of the target fire by 1 as flame is turned to sound.'),
    'Apollo’s Fearful Gaze': tabla('Light Source', '', ['Light Source — Penalty', 'Moonlight or Candlelight — –1', 'Torchlight — –3', 'Bonfire — –5', 'Daylight — Incapacitated']),
    'A Day’s Worth of Weaving': tabla('Cloth Bolt’s', 'It is a harder task', ['Cloth Bolt’s Quality — Level — Craft Magic Ease Factor', 'Shoddy — Trivial — 6', 'Standard — Simple — 9', 'Superior — Average — 15', 'Excellent — Hard — 18']),
    'Mend Thy Broken Strings': tabla('Task', 'Casting requisites', ['Task — Complexity — Finesse Roll', 'Clean instrument — Trivial — 3+', 'Re-tune a crwth — Simple — 6+', 'Re-string a fiddle — Easy — 9+', 'Straighten a bow — Average — 12+', 'Re-glue a frame — Hard — 15+']),
    'Confound the Rival Singer': lambda t: t.replace(' Finesse Roll:', '\nFinesse Roll:'),
    'Amor y Psique': tabla('Inteligencia + Precisión Bono', 'Una vez disipado', ['Inteligencia + Precisión — Bono', '3 — +0 (el objetivo no identifica el olor como si fuera del magus)', '6 — +1 (el objetivo encuentra el olor ligeramente atractivo)', '9 — +2 (el objetivo encuentra el olor atractivo)',
        '12 — +3 (el objetivo encuentra el olor muy atractivo)', '15 — +4 (el olor es completamente desconocido para el objetivo, que siente una poderosa atracción hacia el portador del mismo)',
        '18 — +5 (el olor dispara las fantasías del objetivo y le hace experimentar sensaciones antes desconocidas).', '21+ — El blanco se enamora del lanzador']),
    'El émulo del perfume del califa': tabla('Factor de dificultad Perfume', 'Con tiradas de Precisión', ['Factor de dificultad — Perfume emulado', 'Pifia — El objetivo del hechizo genera un olor nauseabundo (-3 a cualquier tirada social)', '3 — El objetivo no emite más que un olor agradable pero anodino',
        '6 — Jazmín, azahar, agua de rosas, agua de manzanas', '9 — Malvavisco, albahaca, narcisos', '12 — Polvo de musgo, sándalo', '15 — Algalia', '18 — Almizcle', '21+ — Ámbar gris']),
}
# la página impresa menos la del PDF
DESFASE = {'HoH:MC': -1, 'TdI': -1}
RITUALES = set()
CAMBIOS = {
    'Touch of the Wild': {'base': '(base 4, +1 Touch, +3 Moon)'},
    'Follower’s Bane': {'base': '(Base 2, +2 Road, +2 Sun)'},
    'Let This Fire Sing You to Sleep': {'base': '(Base 4, +2 Voice, +2 Sun, +1 Part)'},
    'Craft the Mechanism': {'base': '(Base 5 create metal, +1 Touch, +2 Group, +2 for finesse, +1 for Intellego requisite)'},
    'Sustain a Spell of (Form)': {'base': '(Guideline level)'},
    'Bag of Feathers': {'base': '(Base 4, +1 Touch, +3 Moon, +2 Group, +1 requisite (changes animal products into lighter animal products))'},
    'Duplicate the Mechanism': {'base': '(Base 5 create metal, +1 Touch, +2 Group, +2 for finesse, +1 for Intellego requisite)'},
    'El gato camaleón': {'base': '(Base 2, +1 Toque, +1 Diámetro, +1 antinatural)'},
    # el nivel del título lleva +11 de Penetración; el hechizo que se aprende es de nivel 30, según su texto
    'Ward Against Woodland Spirits': {'nivel': 30},
}
MANO = {
    'ToME': [
        {'n': 'Shape of the Leafy Herbivore', 'tec': 'Muto', 'forma': 'Corpus', 'nivel': 20, 'pag': 12, 'alc': 'Personal', 'dur': 'Solar', 'obj': 'Individuo', 'req': 'Animal', 'desc': 'A spell that changes the target into a deer.'},
        {'n': 'Coat of the Slippery Warrior', 'tec': 'Muto', 'forma': 'Corpus', 'nivel': 30, 'pag': 12, 'alc': 'Personal', 'dur': 'Solar', 'obj': 'Individuo', 'req': 'Animal', 'desc': 'Similar to Cloak of the Black Feathers, this spell changes the target into a fish. The caster drapes a small piece of chainmail over her head during the transformation, which ends the spell when removed.'},
        {'n': 'Invocation of the Giant’s Weariness', 'tec': 'Perdo', 'forma': 'Corpus', 'nivel': 25, 'pag': 13, 'alc': 'Voz', 'dur': 'Momentáneo', 'obj': 'Individuo', 'desc': 'This spell causes a target of up to Size +2 to lose one Fatigue level.'}],
    'GotF': [
        {'n': 'My New Best Friend', 'tec': 'Creo', 'forma': 'Mentem', 'nivel': 25, 'pag': 72, 'alc': 'Ojo', 'dur': 'Solar', 'obj': 'Individuo', 'req': 'Muto', 'base': '(Base 5, +1 Eye, +2 Sun, +1 complexity)',
         'desc': 'This spell causes the target to believe that the caster is an old friend. The spell actually causes the caster to be temporarily substituted for one of the target’s real friends, adding realism; which means that the target will not suspect something is wrong, nor concentrate on the substitution unduly. Additionally, once the spell has expired, the target will not necessarily realize that he has been duped. The target will have one pivotal memory about the caster, usually (but not always) about how they became friends; and a host of supporting memories of minor events. Note that the caster does not know the memories that will be replaced, but can be assured of a friendly reaction (the target acquires a ‘Friendly to Caster’ Personality Trait at +3). Only if the target is a misanthrope with no good friends will the memories be entirely false, in which case the target gets an Intelligence roll against an Ease Factor of 9 to reveal the memory as false. Henri’s sigil, which reflects his trading interests, tends to create a memory associated with a business partner or a former transaction.'}],
    'CH': [
        {'n': 'La Llamada del Pastor', 'tec': 'Creo', 'forma': 'Animal', 'nivel': 35, 'pag': 5, 'alc': 'Toque', 'dur': 'Momentáneo', 'obj': 'Grupo', 'rit': True, 'desc': 'Creas un rebaño de 100 ovejas u otro tipo de ganado de tamaño similar.', 'base': '(Base 15, +1 Toque, +2 Grupo +1 Tamaño)'},
        {'n': 'La Caída de Lazarus', 'tec': 'Perdo', 'forma': 'Corpus', 'nivel': 40, 'pag': 5, 'alc': 'Voz', 'dur': 'Momentáneo', 'obj': 'Grupo', 'desc': 'Al lanzar este hechizo apuntas al objetivo con la mano extendida. En los cuerpos de los componentes del grupo se abren heridas de aspecto terrible, fracturando huesos y hendiendo la carne sin importar la armadura que lleven. Cada miembro del Grupo recibe una herida Incapacitado.', 'base': '(Base 20, +2 Voz, +2 Grupo)'}],
    'MoH': [
        {'n': 'Conflagratious Lanyard', 'tec': 'Muto', 'forma': 'Ignem', 'nivel': 30, 'pag': 13, 'alc': 'Toque', 'dur': 'Lunar', 'obj': 'Individuo', 'req': 'Animal', 'desc': 'This is a spell Alexander designed to avenge a personal slight. This spell transforms a large campfire into a bootlace, glove, thong, lanyard, belt, or similar leather product, for Moon Duration. When the spell’s duration expires, the campfire continues burning as a natural fire, if it has sufficient fuel and air. A person wearing the item suffers +5 Damage in the first round, and in each subsequent round provided the fire has sufficient fuel to continue burning. Alexander appears to have used this spell to burn all of his rival’s favorite clothes, by incinerating the contents of a closet. Rumors that the rival’s ship was lost at sea with all hands have never been proven.', 'base': '(Base 10, +1 Touch, +3 Moon, requisite free)'},
        {'n': 'Rapid Excavations', 'tec': 'Muto', 'forma': 'Terram', 'nivel': 30, 'pag': 14, 'alc': 'Voz', 'dur': 'Solar', 'obj': 'Parte', 'req': 'Aquam', 'desc': 'This spell allows Alexander to turn large volumes of sand into water, which rapidly dissipates in the desert heat. Alexander uses this spell to excavate sites that have become sand-bound, and to disorient foes by making the ground they are standing on into a deep waterhole. This spell can affect one hundred cubic yards of sand. Alexander can alter the shape of the space affected with a Finesse Roll.', 'base': '(Base 3, +2 Voice, +2 Sun, +2 Part, +1 large target)'},
        {'n': 'Foras Vim', 'tec': 'Rego', 'forma': 'Terram', 'nivel': 15, 'pag': 31, 'alc': 'Voz', 'dur': 'Momentáneo', 'obj': 'Grupo', 'desc': 'An easily fast-cast defense against other magi, this spell shoots a choking cloud of dust and gravel at its targets. Those within the cloud are blinded by the dust and grit, and find it difficult to breathe. Casting a spell while in the cloud requires a Stamina + Concentration roll against an Ease Factor of 12. This spell also has uses in detecting invisible opponents. Conscientia has been meaning to get around to mastering this spell so that she can fast cast it ever since she created it. Maybe next season ...', 'base': '(Base 3, +2 Voice, +2 Group)'},
        {'n': 'Repel Winter’s Clutches', 'tec': 'Creo', 'forma': 'Ignem', 'nivel': 5, 'pag': 75, 'alc': 'Toque', 'dur': 'Concentración', 'obj': 'Individuo', 'desc': 'Rapidly warms the target with an internal heat. This can be used to quickly defrost an object, or, if applied quickly enough, to save an individual from freezing to death. When using this spell in conjunction with treating hypothermia, the Medicine roll receives a bonus of +5.', 'base': '(Base 3, +1 Touch, +1 Conc)'},
        {'n': 'Conflagrative Servant', 'tec': 'Creo', 'forma': 'Ignem', 'nivel': 45, 'pag': 111, 'alc': 'Voz', 'dur': 'Solar', 'obj': 'Individuo', 'req': 'Rego', 'desc': 'This spell creates a four-pace-tall man-shaped mass of brightly burning flames. This mass of flames responds to the verbal commands of the caster. Commands have to be very simple, like “follow me” or “wrap yourself around that creature and hold on.” The conflagrative servant is made of fire hot enough to do +5 damage to things that the servant touches or that touch the servant. The conflagrative servant is insubstantial but cannot pass through solid objects. The insubstantial nature of the servant also normally prevents it from manipulating objects. When created, the conflagrative servant has a Size of +3, Strength and Stamina scores of +5 (although it has no substance to touch things), and Dexterity and Quickness scores of –2. The conflagrative servant has no Abilities. The conflagrative servant is subject to damage from Perdo Ignem spells and water. When the conflagrative servant is injured by these means, it shrinks in size. Every size category that the conflagrative servant shrinks, it loses 2 points from its Strength and Stamina scores and gains 1 point in its Dexterity and Quickness scores. The conflagrative servant is extinguished if it shrinks to smaller than a candle flame in size (Size –10). Ranulf frequently casts Flames of Stone upon his conflagrative servants in order to allow them to perform manual labor. This makes the conflagrative servant substantial and vulnerable to physical damage. Any damage done to the conflagrative servant causes it to shrink as detailed above. A Light Wound shrinks the servant one size level, a Medium Wound shrinks the servant two size levels, and so on. Ranulf also frequently uses multiple invocations of Discriminating Flames on the servants to enable them to use tools and enter structures without causing tremendous damage.', 'base': '(Base 10, +2 Voice, +2 Sun, +1 size, +1 requisite, +1 complexity)'},
        {'n': 'Summer’s Blessing', 'tec': 'Muto', 'forma': 'Ignem', 'nivel': 30, 'pag': 124, 'alc': 'Voz', 'dur': 'Solar', 'obj': 'Individuo', 'req': 'Terram', 'desc': 'This spell turns the heat and flames of a large campfire into a small, very hard object, such as a gem or a piece of metal. If the object is broken the flame returns, but it dies if there is nothing to burn. While the spell lasts, the object is constantly emitting heat equal to a warm summer’s day; this heat warms everything within a few paces.', 'base': '(Base 5, +2 Voice, +2 Sun, requisite is free, +1 constantly releasing heat)'},
    ],
    # TMRE 104 (The Lucid Dreamer, The Path y The Road To Lemnos): ya están, traducidos, en «Cultos Mistéricos», pág. 15
    'HMRE': [
        {'n': 'Ojos para el príncipe', 'tec': 'Intellego', 'forma': 'Vim', 'nivel': 15, 'pag': 59, 'alc': 'Personal', 'dur': 'Concentración', 'obj': 'Vista', 'desc': 'El lanzador puede detectar criaturas feéricas con un poder de 40 o superior. El efecto permite al lanzador reconocer a la criatura incluso si está disfrazada o es invisible, y no necesita penetrar la Resistencia mágica de la criatura. Sin embargo, el efecto no permite que el lanzador vea a través de los objetos interpuestos.', 'base': '(Base: 2, +1 Conc, +4 Vista)'},
    ],
}
