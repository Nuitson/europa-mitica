"""Las reglas de combate opcionales de «Lords of Men» (Atlas Games, 2011; cap. IX «Optional Combat Rules», impresas pp. 117-135) para la
página #lords-of-men (js/app/saga/lords-of-men.js, grupo e): data/lom-e.json.

  python -X utf8 herramientas/lom_e.py            (solo comprueba y escribe un resumen)
  python -X utf8 herramientas/lom_e.py escribe    (además escribe data/lom-e.json)

Lee libros/en/lom.pdf con pdftotext (la página del PDF es la impresa), páginas 117 a 135. El texto se toma tal cual lo dice el libro (en
inglés): los párrafos salen de la extracción normal de pdftotext (que ya los une), pero esa extracción mezcla las columnas, los recuadros y
las tablas, así que cada pestaña dice con anclas en qué orden se leen los tramos. Las tablas se montan a mano mirando la extracción -raw
(que las deja en orden de lectura) y la de maquetación. Todas las líneas de la extracción tienen que usarse una vez y solo una (se comprueba).
«Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'en', 'lom.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'lom-e.json')
FUENTE = '«Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games)'

# palabras que la extracción une al quitar el guion de fin de línea y que en el libro llevan guion de verdad
GUIONES = {'sixsecond': 'six-second', 'everchanging': 'ever-changing', 'timeconsuming': 'time-consuming', 'lifethreatening': 'life-threatening',
           'NonLethal': 'Non-Lethal', 'armor– clad': 'armor–clad', 'Threequarters': 'Three-quarters', 'chesthigh': 'chest-high'}
# títulos: h = título grande del libro, c = título pequeño
TITULOS_H = ['The Combat Round', 'Tactical Movement', 'Engaging and Disengaging', 'Attacking and Defending', 'Mounted Combat', 'Battlefield Situations',
             'Specific Situations', 'Fighting Indoors and in Narrow Spaces', 'Special Effects', 'Advanced Group Combat', 'Morale and Discipline']
TITULOS_C = ['When to Use Combat Rounds', 'Initiative', 'When to Roll Initiative', 'Actions in Combat', 'Not Everything is an Action', 'Examples of Actions',
             'Reactions', 'Extended Actions', 'Option: Fast Actions', 'Delaying Actions', 'Option: Interrupting Actions', 'Option: Fast Casting as Interruption',
             'Moving in Combat', 'Movement and Groups', 'Obstacles, Barriers, and Movement', 'Engaging in Combat', 'Effects of Being Engaged',
             'Engagement and Defenders', 'Option: No Engagement for Missile Combat', 'Option: No Missiles While Engaged in Melee',
             'Option: Defenders as Interceptors', 'Disengaging', 'Attempting to Disengage', 'Automatic Disengagement', 'Option: Reckless Disengagement',
             'Attacking', 'Charging on Foot', 'Option: Condensed Notation for Combat Scores', 'Option: Interrupting a Charge', 'Option: Ready Missiles',
             'Option: Constriction Attacks', 'Defending', 'Defense when Unarmed', 'Helpless Characters', 'Option: Diceless Defense',
             'Option: No Defense for Missile Weapons', 'Option: Evasion', 'Option: Lasting Consequences of Serious Damage', 'Option: Mitigating Deadly Wounds',
             'Suggestions for Combat Botches', 'Untrained Mounts', 'Mounted Movement', 'Charging on Horseback', 'Option: Shock of the Charge',
             'Shooting Missiles from Horseback', 'Actions Taken by Horses', 'Attacking Horses', 'Wounding Horses', 'Controlling a Panicked Horse',
             'Option: Defensive Bonus for Moving Horses', 'Mounting and Dismounting', 'Leaping from the Saddle', 'Option: Vaulting Into the Saddle',
             'Falling from Horseback', 'Being Pinned Under a Horse', 'General Situational Modifiers', 'Cover', 'Concealment, Darkness, and Invisibility',
             'Higher Ground', 'Light Sources and Range of Visibility', 'Option: NonLethal Combat', 'Non-Lethal Damage: Bruises', 'Recovering from Bruises',
             'Weapons and Bruises', 'Accelerated Group Training', 'The Leader’s Actions', 'Discipline', 'Morale', 'Disordered Groups', 'Routed Groups',
             'Rallying a Group', 'Groups With No Leader']
# líneas que son una fórmula del libro (el recuadro de una tirada)
FORMULAS = ('Walk:', 'Hurry:', 'Run:', 'Action Priority Total:', 'Resist Charge While', 'Maintain or Regain Control', 'Leap from the Saddle:',
            'Vault Into the Saddle:', 'Recovery Total:', 'Shorten Training Time:', 'Group Discipline:', 'Group Morale:', 'Rally a Group:',
            'Replace a Vanguard in Combat:', 'Assume Leadership in Combat:', 'Axe/Heater Shield:', 'Fist:', 'Heater Shield:')
FINALES = ('.', '!', '?', ':', '”', '"', ')')

def arregla(t):
    t = re.sub(r'(?<=[A-Za-z])̶', '-', t).replace('̶', '−')   # el libro usa un trazo suelto como guion y como signo menos
    for a, b in GUIONES.items():
        t = t.replace(a, b)
    return re.sub(r'\s+', ' ', t).strip()

def leer():
    L = []
    for p in range(117, 136):
        t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True, check=True).stdout.decode('utf8').replace('\r', '')
        for l in t.replace('\x0c', '\n').split('\n'):
            l = l.strip()
            if not l or l == 'Lords of Men' or l == str(p):
                continue
            L.append(l)
    # un título de dos líneas y un título pegado a su párrafo
    i = L.index('Option: Condensed Notation for'); assert L[i + 1] == 'Combat Scores'; L[i] += ' Combat Scores'; del L[i + 1]
    i = next(n for n, l in enumerate(L) if l.startswith('Heater Shield: Defense +11 This may'))
    L[i:i + 1] = ['Heater Shield: Defense +11', L[i][len('Heater Shield: Defense +11 '):]]
    return L

L = leer()
USO = [0] * len(L)

def idx(a, desde=0):
    """línea que empieza por a (si acaba en $, la línea entera es a), a partir de la línea desde"""
    ex = a.endswith('$')
    a = a.rstrip('$')
    for i in range(desde, len(L)):
        if (L[i] == a) if ex else L[i].startswith(a):
            return i
    raise SystemExit('no encuentro: ' + a)

def sp(a, b=None, desde=0):
    """tramo de líneas, de la que empieza por a (incluida) a la que empieza por b (excluida)"""
    i = idx(a, desde)
    j = idx(b, i + 1) if b else len(L)
    for k in range(i, j):
        USO[k] += 1
    return L[i:j]

def X(a, b, desde=0):
    """líneas que se descartan porque se montan a mano (tablas, recuadros)"""
    return sp(a, b, desde) and None

def fm(a, n):
    """una fórmula que el PDF corta en n líneas"""
    i = idx(a)
    for k in range(i, i + n):
        USO[k] += 1
    return {'f': arregla(' '.join(L[i:i + n]))}

def terminal(t):
    return t.endswith(FINALES)

def une(a, b):
    return a[:-1] + b if a.endswith('-') and b[:1].islower() else a + ' ' + b

def bloques(items):
    """items (líneas del libro en el orden bueno o bloques ya hechos) -> bloques de la página"""
    out, cur, k = [], None, 0
    flat = list(items)
    def vacia():
        nonlocal cur
        if cur is not None:
            out.append({'p': arregla(cur)}); cur = None
    while k < len(flat):
        x = flat[k]; k += 1
        if isinstance(x, dict):
            vacia(); out.append(x); continue
        if x in TITULOS_H or x in TITULOS_C:
            vacia(); out.append({'h' if x in TITULOS_H else 'c': arregla(x)}); continue
        if x.startswith('•'):
            vacia()
            g = x
            while k < len(flat) and isinstance(flat[k], str) and flat[k] not in TITULOS_H and flat[k] not in TITULOS_C:
                s = flat[k]
                if s.startswith('•'): g += ' ' + s
                elif g.endswith('-'): g = g[:-1] + s
                elif s[:1].islower() or s[:1] == '(' or not g.endswith(('.', ')', '!', '?')): g += ' ' + s
                else: break
                k += 1
            out.append({'l': [arregla(t) for t in g.split('•') if t.strip()]}); continue
        if x.startswith(FORMULAS):
            vacia(); out.append({'f': arregla(x)}); continue
        if cur is not None and (x[:1].islower() or not terminal(cur)):
            cur = une(cur, x)
        else:
            vacia(); cur = x
    vacia()
    return out

def caja(titulo, lineas):
    return {'caja': titulo, 'p': [b['p'] for b in bloques(lineas)]}

def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota: d['nota'] = nota
    return {'tabla': d}

def lista_con_intro(lineas):
    """«frase. • uno • dos» -> párrafo y lista"""
    t = ''
    for l in lineas:
        t = une(t, l) if t else l
    partes = [arregla(x) for x in t.split('•') if x.strip()]
    return [{'p': partes[0]}, {'l': partes[1:]}]

SEC = []
def seccion(id, n, pags, items):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': bloques(items)})


def semilla(titulo, fin):
    """un recuadro «Story Seed»: el título es una línea y el texto llega hasta la línea que empieza por fin"""
    i = idx(titulo + '$'); USO[i] += 1
    return caja(titulo, sp(L[i + 1], fin, i + 1))

# ---------------------------------------------------------------------------------------------------------------- las pestañas
def construye():
    # ---- la ronda de combate (pp. 117-118)
    X('Chapter Nine', 'This chapter expands')
    seccion('e-ronda', 'La ronda de combate y las acciones', '117-118', [
        {'n': 'Chapter Nine'}, {'h': 'Optional Combat Rules'}, *sp('This chapter expands', 'Delaying Actions$')])
    # ---- retrasar e interrumpir (pp. 118-120)
    seccion('e-interrupciones', 'Retrasar e interrumpir acciones', '118-120', sp('Delaying Actions$', 'Charging on Foot and Mounted Movement'))
    # ---- movimiento táctico (pp. 120-121)
    terreno = [{'c': 'Terrain Examples'}, {'p': arregla(L[idx('The following examples cover')])}]
    X('Terrain Examples$', 'The following examples cover')
    X('The following examples cover', 'Difficult Terrain$')
    X('Difficult Terrain$', 'Movement speed halved')
    dif = lista_con_intro(sp('Movement speed halved', 'Hazards$'))
    X('Hazards$', 'Extra botch die (or dice)')
    pel = lista_con_intro(sp('Extra botch die (or dice)', 'Obstacles$'))
    X('Obstacles$', 'Requires special action')
    X('Requires special action', 'Action Type Stress Roll')
    X('Action Type Stress Roll', 'rolls related to movement')
    obst = tabla('Obstacles', ['Action', 'Action Type', 'Stress Roll', 'Ease Factor'], [
        ['Force open a normal door', 'Ext.', 'Str', '9'], ['Force open a reinforced door', 'Ext.', 'Str', '12'],
        ['Open a door or window', 'Std.', 'none needed', 'n/a'], ['Pick a lock', '5-rd. Ext.', 'Dex + Legerdemain', '12*']],
        '* See City & Guild, page 78, for more information.')
    seccion('e-movimiento', 'Movimiento táctico y terreno', '120-121', [
        *sp('Tactical Movement$', 'All of the movement rules'), *sp('Charging on Foot and Mounted Movement', 'Movement and Groups$'),
        *sp('Movement and Groups$', 'Tactical Movement$'), *sp('All of the movement rules', 'Terrain Examples$'),
        *sp('rolls related to movement', 'Cover is terrain'),
        *terreno, {'c': 'Difficult Terrain'}, *dif, {'c': 'Hazards'}, *pel, {'c': 'Obstacles'}, {'p': 'Requires special action to move across.'}, obst,
        *sp('Cover is terrain', 'Engaging and Disengaging$')])
    # ---- trabarse y desengancharse (pp. 121-123)
    for a in ('Engaging and Disengaging$', 'The following two rules', 'in combat whenever he’s within range'):
        USO[idx(a)] += 1
    t = L[idx('The following two rules')] + ' ' + L[idx('in combat whenever he’s within range')]
    intro, resto = t.split('Edition: ', 1)
    fin1 = 'can plausibly do so.'; i = resto.index(fin1) + len(fin1)
    r1, resto = resto[:i], resto[i + 1:]
    j = resto.index('opponent.') + len('opponent.')
    r2, p3 = resto[:j], resto[j + 1:]
    seccion('e-trabarse', 'Trabarse en combate y defensores', '121-122', [
        {'h': 'Engaging and Disengaging'}, {'p': intro + 'Edition:'}, {'l': [r1, r2]}, {'p': p3}, *sp('Engaging in Combat$', 'Disengaging$')])
    seccion('e-desenganche', 'Desengancharse', '122-123', sp('Disengaging$', 'Attacking and Defending$'))
    # ---- atacar y defenderse (pp. 123-125)
    seccion('e-ataque', 'Atacar y defenderse', '123-125', [
        *sp('Attacking and Defending$', 'Once a creature'), *sp('Option: Ready Missiles', 'Completely unarmed'),
        *sp('Once a creature', 'Defense when Unarmed$'), *sp('Defense when Unarmed$', 'Option: Ready Missiles'),
        *sp('Completely unarmed', 'Option: Evasion$')])
    seccion('e-evasion', 'Evasión (opcional)', '125', [
        *sp('Option: Evasion$', 'Evasion Total on Foot'), fm('Evasion Total on Foot', 2), fm('Evasion Total While Mounted', 2),
        *sp('You can use Evasion with the diceless', 'Option: Lasting Consequences')])
    # ---- heridas duraderas, mitigar heridas y pifias (pp. 125-126)
    seccion('e-heridas', 'Consecuencias duraderas, mitigar heridas y pifias', '125-126', [
        *sp('Option: Lasting Consequences', 'Minor Flaws'),
        {'c': 'Minor Flaws'}, {'l': ['Afflicted Tongue', 'Disfigured', 'Fragile Constitution', 'Hobbled (Houses of Hermes: Mystery Cults, page 136)', 'Lame', 'Missing Ear', 'Missing Eye', 'Missing Hand', 'Palsied Hands']},
        {'c': 'Major Flaws'}, {'l': ['Blind', 'Crippled', 'Enfeebled', 'Mute', 'No Hands']},
        *sp('Suggestions for Combat Botches', 'Untrained Mounts$')])
    X('Minor Flaws', 'Suggestions for Combat Botches')
    # ---- combate montado (pp. 126-128)
    mov = tabla('Mounted Movement Rates', ['Gait', '–3 or less', '–2 to –1', '0', '+1 to +2', '+3 to +4', '+5'], [
        ['Walk/Amble', '7', '8', '10', '12', '15', '18'], ['Trot', '12', '15', '20', '25', '30', '35'],
        ['Canter', '20', '25', '30', '35', '45', '50'], ['Gallop', '30', '40', '50', '60', '70', '80']])
    efe = tabla('Effects of Mounted Movement', ['Gait', 'Penalty to Missile Attacks', 'Falling Damage', 'Extended Action Ease Factor', 'Defensive Bonus (Optional)'], [
        ['None (stationary)', '0', 'Horse’s Size* + stress die', '0', '0'], ['Walk/Amble or Trot', '−1', '(Horse’s Size + 2)* + stress die', '6', '+1'],
        ['Canter', '−3', '(Horse’s Size + 4)* + stress die', '9', '+3'], ['Gallop −6', '–6', '(Horse’s Size + 6)* + stress die', '12', '+6']],
        '* The bonus (but not the die result) is doubled if the character falls on a hard surface, and halved if he lands on a soft surface like plowed earth.')
    i0 = idx('Mounted Movement Rates$'); USO[i0] += 1
    intro_mov = sp('Horses have four gaits', 'Gait$')
    X('Gait$', 'Effects of Mounted Movement$')
    USO[idx('Effects of Mounted Movement$')] += 1
    texto_efe = sp('A horse’s gait affects', 'Gait$', idx('Effects of Mounted Movement$'))
    X('Gait$', '* The bonus (but not', idx('Effects of Mounted Movement$'))
    X('* The bonus (but not', 'Like a foot charge')
    seccion('e-montado', 'Combate montado: aires, carga y Shock of the Charge', '126-128', [
        *sp('Mounted Combat$', 'A mounted charge is similar'), *sp('Untrained Mounts$', 'Charging on Horseback$'),
        *intro_mov, mov, {'c': 'Effects of Mounted Movement'}, *texto_efe, efe,
        *sp('Charging on Horseback$', 'Mounted Combat$'), *sp('A mounted charge is similar', 'Mounted Movement Rates$'), *sp('Like a foot charge', 'Magica against'),
        *sp('Option: Shock of the Charge', 'Resist Charge While Mounted'), *sp('Magica against', 'When the mounted charge hits'),
        *sp('When the mounted charge hits', 'Option: Shock of the Charge'), fm('Resist Charge While Mounted', 2),
        *sp('A rider with a cantled saddle', 'Resist Charge While on Foot'), *sp('Resist Charge While on Foot', 'Attacking Horses$')])
    # ---- caballos heridos, pánico y caídas (pp. 128-129)
    seccion('e-caballos', 'Caballos heridos, pánico, desmontar y caídas', '128-129', [
        *sp('Attacking Horses$', 'Story Seed: The Wounded Steed'), *sp('trol until something', 'A panicked horse usually'),
        semilla('Story Seed: The Wounded Steed', 'trol until something'), *sp('A panicked horse usually', 'Battlefield Situations$')])
    # ---- situaciones de batalla (pp. 129-131)
    cob = tabla('Cover', ['Amount of Cover', 'Defense Bonus', 'Example'], [
        ['One-quarter', '+3', 'Standing behind a slender tree'], ['One-half', '+6', 'Standing behind a corner or in an open doorway'],
        ['Three-quarters', '+9', 'Standing behind a chest-high wall'], ['Near total', '+12', 'Standing behind a loophole or a door that is ajar']])
    ocu = tabla('Concealment', ['Concealment', 'Examples', 'Melee Attack Bonus', 'Defense Bonus'], [
        ['Light', 'Fog, shadows, moonlight, underbrush, half of body concealed', '+1', '+3'],
        ['Medium', 'Smoke, faint moonlight, dense foliage, three-quarters of body concealed', '+3', '+6'],
        ['Heavy', 'Typical dark night', '+6', '+9'], ['Total', 'Lightless underground cave', '+9', '+9']])
    vis = tabla('Light Sources and Range of Visibility', ['Conditions', 'Moonlight', 'Torchlight', 'Heavy Rain', 'Fog', 'Heavy Smoke or Fog'], [
        ['None', 'n/a', '3', '10', 'n/a', 'n/a'], ['Light', '0', '5', '20', '0', '0'], ['Medium', '20', '10', '30', '20', '2'],
        ['Heavy', '50', '15', '50', '40', '4'], ['Total', '100', '25', '100', '80', '10']])
    a1 = sp('Battlefield Situations$', 'Amount of Cover')
    X('Amount of Cover', 'Concealment, Darkness, and Invisibility$')
    a2 = sp('Concealment, Darkness, and Invisibility$', 'Melee Attack Bonus Defense Bonus')
    X('Melee Attack Bonus Defense Bonus', 'These bonuses and penalties')
    a3 = sp('These bonuses and penalties', 'Conditions Moonlight')
    X('Conditions Moonlight', 'Fighting Indoors and in Narrow Spaces$')
    seccion('e-situaciones', 'Situaciones de batalla: cobertura, ocultación, visibilidad y terreno', '129-131', [
        *a1, cob, *a2, ocu, *a3, vis, *sp('Fighting Indoors and in Narrow Spaces$', 'Option: NonLethal Combat')])
    # ---- combate no letal y Bruises (pp. 131-132)
    bru = tabla('Bruise Table', ['Bruise Level', 'Penalty', 'Recovery Interval', 'Improvement Ease Factor', 'Residual Wound'], [
        ['Light', '−1', 'Quarter Hour', '10', 'None'], ['Medium', '−3', 'One Hour', '12', 'None'], ['Heavy', '−5', 'Two Hours', '15', 'Light Wound'],
        ['Incapacitating', 'Unconscious', 'Two Hours', '15', 'Medium Wound'], ['Fatal', 'Unconscious', 'Two Hours', '15', 'Incapacitating']])
    X('Bruise Level', 'so, due to the awkwardness')
    seccion('e-nolethal', 'Combate no letal y Bruises', '131-132', [
        *sp('Option: NonLethal Combat', 'Non-Lethal Damage: Bruises$'), *sp('Non-Lethal Damage: Bruises$', 'tack as usual'),
        *sp('Instead of inflicting loss', 'If the Recovery Total'), *sp('tack as usual', 'Instead of inflicting loss'),
        *sp('If the Recovery Total', 'Bruise Level'), *sp('Ritual. For example', 'Weapons and Bruises$'), bru,
        *sp('Weapons and Bruises$', 'Sometimes the best way'), *sp('so, due to the awkwardness', 'Special Effects$'),
        semilla('Your Arms are Too Short to Box with that Giant', 'Ritual. For example')])
    # ---- maniobras especiales (pp. 132-133)
    man = tabla('Example Maneuvers Table', ['Example Maneuver', 'Attack Total', 'Defense Choices', 'Advantage Required'], [
        ['Trip or Throw', 'Brawl Attack', 'Defense, Evasion, or stress die + Dex + Brawl + Size', '3'],
        ['Grapple', 'Brawl Attack', 'Defense, Evasion, or stress die + Str + Brawl + Size', '1'],
        ['Pin', 'Brawl Attack', 'Brawl, Defense, Evasion, or stress die + Str + Brawl + Size', '6'],
        ['Tackle', 'Brawl Attack', 'Defense, Evasion, or stress die + Dex + Brawl + Size', '1'],
        ['Disarm', 'Any Attack', 'Defense or Evasion', '9'],
        ['Grab Worn Item', 'Brawl Attack', 'Defense, Evasion, or stress die + Str + Brawl + Size', '6'],
        ['Unseat Rider', 'Brawl or Weapon Attack', 'Defense, Evasion, or stress die + Dex + Ride', '6'],
        ['Wrest Weapon', 'Brawl Attack', 'Defense, Evasion, or Melee Attack', '12']])
    X('Example Maneuvers Table', 'as a large tree')
    seccion('e-maniobras', 'Maniobras especiales', '132-133', [
        *sp('Special Effects$', 'Your Arms are Too Short'), *sp('Sometimes the best way', 'Example Maneuvers Table'),
        *sp('as a large tree', 'Advanced Group Combat$'), man, semilla('Story Seed: Big Angus and the Prize', 'the group cannot become')])
    # ---- grupos: entrenamiento acelerado y el líder (pp. 133-134)
    ent = tabla('Training Time', ['Training Time', 'Ease Factor'], [['Two Months', '6'], ['Six Weeks', '9'], ['One Month', '12'], ['Fortnight', '15'], ['One Week', '18']])
    X('Training Time$', 'The characters being trained')
    i = idx('ters whether the group acts first'); USO[i] += 1
    resto = L[i][len('ters whether the group acts first or the leader '):]   # el libro repite estas palabras al cambiar de página
    seccion('e-grupos', 'Grupos: entrenamiento acelerado y el líder', '133-134', [
        *sp('Advanced Group Combat$', 'Story Seed: Big Angus'), *sp('the group cannot become', 'Training Time$'), ent,
        *sp('The characters being trained', 'Story Seed: The Greatest Weapon'), resto, *sp('If the leader (or any member', 'Morale and Discipline$'),
        semilla('Story Seed: The Greatest Weapon', 'ters whether')])
    # ---- moral, disciplina, desorden, derrota y reunir al grupo (pp. 134-135)
    dis = tabla('Example Discipline Ease Factors', ['Event', 'Ease Factor'], [
        ['Group moves across difficult terrain', '3'], ['Group runs (without charging)', '6'], ['Enemy disengages (without routing)', '6'],
        ['Enemy routs', '9'], ['Group disengages', '9'], ['Group changes between melee and missile combat', '6']])
    mor = tabla('Example Morale Ease Factors', ['Event', 'Ease Factor'], [
        ['Taking wounds from missile fire when having no missiles of its own', '6'], ['Charged by an approximately equal force', '6'],
        ['Charged by an obviously superior force', '9'], ['Ambushed or attacked from the rear', '9'],
        ['All members of the group reach Wound Penalty of −3 or worse', '9'], ['The vanguard or leader killed, Incapacitated, or disabled by magic', '9']])
    ral = tabla('Rally Ease Factor', ['Situation', 'Rally Ease Factor'], [
        ['Not engaged in combat', '3'], ['Taking enemy missile fire', '6'], ['Engaged in melee', '9'], ['Routed and being hotly pursued', '12'],
        ['Group has sustained casualties', '+1 to Ease Factor'], ['Group has sustained 50% casualties or more', '+3 to Ease Factor']])
    X('Example Discipline Ease Factors', 'Morale$')
    X('Example Morale Ease Factors', 'Disordered Groups$')
    X('Situation$', 'Groups With No Leader$')
    seccion('e-moral', 'Disciplina, moral, desorden y derrota de grupos', '134-135', [
        *sp('Morale and Discipline$', 'Example Discipline Ease Factors'), dis,
        *sp('Morale$', 'Example Morale Ease Factors'), mor,
        *sp('Disordered Groups$', 'Situation$'), ral, *sp('Groups With No Leader$')])

def main():
    construye()
    falta = [(i, L[i][:70]) for i, u in enumerate(USO) if u != 1]
    if falta:
        print('LÍNEAS SIN USAR O REPETIDAS:')
        for i, t in falta: print('  ', i, USO[i], t)
        raise SystemExit(1)
    if 'escribe' in sys.argv:
        with open(SALIDA, 'w', encoding='utf8') as f:
            json.dump({'fuente': FUENTE, 'sec': SEC}, f, ensure_ascii=False, indent=1)
            f.write('\n')
    for s in SEC:
        print(s['id'], s['n'], s['pags'], len(s['bloques']), 'bloques')
    print('todas las líneas usadas una vez:', len(L))

if __name__ == '__main__':
    main()
