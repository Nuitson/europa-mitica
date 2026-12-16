# -*- coding: utf-8 -*-
"""«Reinos de Poder: La Magia», cap. IV «Creación de Personajes Mágicos» (libros/es/rop-m.pdf, PDF 39-68; página impresa + 1 = PDF)
-> data/rm-b.json {fuente, sec:[{id, n, pags, bloques}]}. Texto literal del libro (con sus erratas). No repite el texto de cada Virtud, Defecto,
Cualidad, Inferioridad ni los 16 Poderes Habituales (están en el compendio #virtudes-defectos y en el asistente de criaturas).
Bloques: {h}, {c}, {f}, {n}, {l:[...]}, {caja,p:[...]}, {tabla:{t,cab,filas,nota}}, {p}."""
import json, os, re, subprocess, sys
sys.stdout.reconfigure(encoding='utf-8')
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'rop-m.pdf')
_C = {}
def pag(p):
    if p not in _C:
        t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-raw', '-f', str(p), '-l', str(p), PDF, '-'], capture_output=True).stdout.decode('utf8')
        _C[p] = [l.rstrip() for l in t.replace('\x0c', '').split('\n')]
    return _C[p]

def tramo(p, a, b=None, desde=0, cabe_b=False):
    """líneas de la página p desde la primera que contiene a (a partir de `desde`) hasta la anterior a la que contiene b (o la que contiene b si cabe_b)"""
    L = pag(p)
    i = next(k for k in range(desde, len(L)) if a in L[k]) if a else 0
    j = len(L)
    if b:
        j = next(k for k in range(i + 1, len(L)) if b in L[k]) + (1 if cabe_b else 0)
    return L[i:j]

FIN = ('.', ':', '?', '!', '»', '”', ')', '"')
def parrafos(L, ancho=None):
    L = [l.strip() for l in L if l.strip()]
    if not L: return []
    ls = sorted(len(l) for l in L if l != '\x07')
    mx = ancho or ls[int(len(ls) * 0.85)]
    tope = ls[-1] if len(ls) < 4 else ls[int(len(ls) * 0.97)]
    out, cur = [], ''
    for k, l in enumerate(L):
        if l == '\x07':
            if cur: out.append(cur); cur = ''
            continue
        if cur.endswith('-') and l[:1].islower() and not cur.endswith(' -'):
            cur = cur[:-1] + l
        else:
            cur = (cur + ' ' + l) if cur else l
        sig = L[k + 1] if k + 1 < len(L) else ''
        cabe = bool(sig) and len(l) + 1 + len(sig.split(' ')[0]) <= tope and sig[:1].isupper()
        if l.endswith(FIN) and (len(l) < mx * 0.82 or cabe):
            out.append(cur); cur = ''
    if cur: out.append(cur)
    return out

def P(p, a, b=None, **kw):
    return parrafos(tramo(p, a, b, **{k: v for k, v in kw.items() if k == 'desde'}), kw.get('ancho'))

def bl(ps): return [{'p': x} for x in ps]
def caja(titulo, ps): return {'caja': titulo, 'p': ps}
def tabla(t, cab, filas, nota=None):
    d = {'t': t, 'cab': cab, 'filas': filas}
    if nota: d['nota'] = nota
    return {'tabla': d}

def idx(p, frase, desde=0):
    L = pag(p)
    if frase.startswith('='):
        return next(k for k in range(desde, len(L)) if L[k].strip() == frase[1:])
    return next(k for k in range(desde, len(L)) if frase in L[k])
def R(p, a, b=None, inc_a=True, desde=0):
    """párrafos de la página p entre las líneas que contienen a y b"""
    L = pag(p)
    i = idx(p, a, desde) + (0 if inc_a else 1)
    j = idx(p, b, i) if b else len(L)
    return parrafos(L[i:j])
def uno(ps): return ' '.join(ps)
def cat(*listas):
    """une listas de párrafos; si una acaba sin punto, su último párrafo sigue en el primero de la siguiente (salto de página)"""
    out = []
    for ps in listas:
        ps = list(ps)
        if out and ps and not out[-1].endswith(FIN):
            if out[-1].endswith('-') and ps[0][:1].islower(): out[-1] = out[-1][:-1] + ps[0]
            else: out[-1] += ' ' + ps[0]
            ps = ps[1:]
        out += ps
    return out

SEC = []
def sec(id, n, pags, B): SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': B})

# ---------------------------------------------------------------- 1. Creación y concepto
def s_creacion():
    B = [{'h': 'Creación de Personajes Mágicos'}]
    B += bl(R(39, 'Estas reglas describen', 'Concepto'))
    B += [{'c': 'Concepto'}]
    B += bl(parrafos(pag(39)[idx(39, 'El primer paso'):idx(39, '1. Elige el concepto')] + pag(40)[idx(40, 'aunque también'):idx(40, 'Para describir rápidamente')]))
    # recuadro «Resumen de la Creación de Personajes Mágicos»
    L = pag(39)
    r = L[idx(39, '1. Elige el concepto'):idx(39, 'Resumen de la Creación')]
    pasos = [[]]
    for l in r:
        if re.match(r'^[1-4]\. ', l): pasos.append([])
        pasos[-1].append(l)
    B += [caja('Resumen de la Creación de Personajes Mágicos', [uno(parrafos(x, 56)) for x in pasos if x])]
    # recuadro «Guía para Personajes»
    B += [caja('Guía para Personajes', R(40, 'Para describir rápidamente', 'Guía para Personajes'))]
    B += [{'n': 'La «Guía para Personajes: el Perro Mágico» (p. 40) y la ficha de Aeolus (p. 44) están en el Bestiario, en el reino mágico.'}]
    B += [{'c': 'Animales mágicos'}] + bl(R(41, 'Los animales mágicos son', 'Espíritus mágicos'))
    B += [{'c': 'Espíritus mágicos'}] + bl(R(41, 'Muchos tipos de personajes', 'Humanos mágicos'))
    B += [{'c': 'Humanos mágicos'}] + bl(cat(R(41, 'Los humanos mágicos suelen', 'Poder Mágico: 0-10'), R(42, 'apariencia monstruosa', 'Inánimes mágicos')))
    B += [{'c': 'Inánimes mágicos'}] + bl(R(42, 'Hay algunos personajes', '=Puntuación'))
    B += [tabla('Tamaño mínimo de un inánime según su Puntuación de Poder', ['Puntuación de poder', 'Tamaño mínimo'],
                [['0', '-21'], ['1', '-18'], ['2', '-15'], ['3', '-12'], ['4', '-9'], ['5', '-6'], ['10', '-3'], ['15', '0'], ['(+5)', '(+3)']])]
    B += bl(R(42, 'Un inánime mágico puede', 'Ejemplo: Aeolus'))
    return B

def ejemplo_aeolus_1():
    # p. 41-42: «Ejemplo: Aeolus» (continúa en la 42 y empieza en la pág. 41 del libro)
    return cat(R(42, 'El personaje de Roberto', None), R(43, 'Aeolus tiene Tamaño +2', 'Estación', ))

def ej(titulo, ps): return caja(titulo, ps)

# ---------------------------------------------------------------- 1 (completo)
def s1():
    B = s_creacion()
    B += [ej('Ejemplo: Aeolus', cat(R(42, 'El personaje de Roberto', None), R(43, 'Aeolus tiene Tamaño +2', 'Estación')))]
    return B

# ---------------------------------------------------------------- 2. Estación y Poder Mágico
def s2():
    B = [{'h': 'Estación'}]
    B += bl(R(43, 'El siguiente paso en la creación', '=Estación del'))
    B += [tabla('Estación y puntos de experiencia iniciales', ['Estación del personaje', 'Puntos de experiencia iniciales'],
                [['Primavera', '120'], ['Verano', '360'], ['Otoño', '720'], ['Invierno', '1200']])]
    B += bl(R(43, 'Aunque lo más seguro', 'Ejemplo: Aeolus'))
    B += [ej('Ejemplo: Aeolus', R(43, 'A la hora de elegir la Estación', 'Personajes con Astucia'))]
    B += [caja('Personajes con Astucia', R(43, 'Los personajes con inteligencia animal', None))]
    B += [{'h': 'Poder Mágico'}]
    B += bl(R(44, 'Tienes que elegir la Puntuación', 'Nivel de poder'))
    B += [tabla('Puntuación de Poder inicial según el nivel de poder de la saga y el papel del personaje', ['Nivel de poder', 'Grog', 'Compañero', 'Magus'],
                [['Bajo', '0', '5', '10'], ['Medio', '3', '10', '20'], ['Alto', '5', '15', '30'], ['Legendario', '10', '25', '50']])]
    B += bl(cat(R(44, 'En esta tabla, los personajes', 'PJs y PNJs'), R(45, 'Los personajes mágicos con la categoría de magi', 'Ejemplo: Aeolus')))
    B += [caja('PJs y PNJs', R(44, 'Como en Ars Magica todos', None, desde=idx(44, 'PJs y PNJs')))]
    B += bl(R(45, 'Gracias al Poder Mágico', 'Ejemplo: Aeolus'))[0:0]
    B += [ej('Ejemplo: Aeolus', cat(R(45, 'Para el Poder Mágico', 'Poder Mágico: 8'), R(46, 'está claramente asociado', 'Toques Finales')))]
    B += [{'h': 'Toques Finales'}]
    B += bl(cat(R(46, 'Los personajes mágicos se terminan', 'Hay cuatro Cualidades'), R(47, 'haya conseguido de forma razonable', 'Cualidades e Inferioridades')))
    return B

# ---------------------------------------------------------------- 3. Poderes Mágicos
def s3():
    B = [{'h': 'Poderes Mágicos'}]
    B += bl(R(46, 'Hay cuatro Cualidades', 'Poderes Mágicos'))
    B += [tabla('Poderes Mágicos', ['Cualidad', 'Niveles de hechizos', 'Tipo de efecto', 'Coste de Poder', 'Iniciativa'], [
        ['Poder Focalizado', '25', 'Espontáneo', 'magnitud', 'Rap – magnitud'],
        ['Poder Menor', '25', 'Formulaico', 'magnitud', 'Rap – (magnitud x 2)'],
        ['Poder Mayor', '50', 'Formulaico', '(magnitud /2)', 'Rap – (magnitud /2)'],
        ['Poder Ritual', '25', 'Ritual', 'magnitud', 'Rap – (magnitud x 2)'],
        ['Poder Personal', '25', 'Limitado', '(magnitud /2)', 'Rap – (magnitud /2)']])]
    B += [{'n': 'Los 16 Poderes Mágicos Habituales (pp. 48-49) están en el asistente de criaturas y su texto, en la referencia de poderes de la creación de criaturas mágicas.'}]
    return B

# ---------------------------------------------------------------- 4. Cualidades e Inferioridades (reglas generales y tablas)
TEMP = [['1', 'Calor antinatural.', 'Tan caliente como estar al lado de un fuego abrasador o junto a lava o hierro fundido.'],
        ['2', 'Calor de un mediodía en el trópico.', ''],
        ['3', '', 'Tan cálido como un precioso día estival en el sur de Europa.'],
        ['4', 'Confortable.', 'Confortable para un residente habitual de los Tribunales de Normandía, Rin, Stonehenge e Hibernia.'],
        ['5', '', 'Tan frío como un gélido día de invierno en el oeste de Europa.'],
        ['6', 'Invierno ártico.', ''],
        ['7', 'Frío antinatural.', '']]

NOMBRES = {
  'Cualidades Mágicas Mayores (3 puntos)': ['Aire Apacible', 'Apariencia Natural', '(Característica) Mejorada', 'Dotado', 'Gigantesco', 'Maestría de la Fatiga', 'Maestría de la Vis', 'Meditación Mágica', 'Poder Focalizado', 'Poder Mayor', 'Poder Ritual', 'Sin Fatiga', 'Virtud Mayor'],
  'Cualidades Mágicas Menores (1 punto)': ['Aguante Mejorado', 'Ataque Mejorado', 'Confianza Mejorada', 'Daño Mejorado', 'Defensa Mejorada', 'El Don de la Palabra', 'Fatiga Mejorada', 'Habilidades Mejoradas', 'Iniciativa Mejorada', 'Poder Aumentado', 'Poder Menor', 'Poder Personal', 'Poderes Mejorados', 'Recuperación Mejorada', 'Resistencia a (Forma)', 'Virtud Menor'],
  'Inferioridades Mágicas Mayores (dan 3 puntos)': ['Apariencia Monstruosa', '(Característica) Reducida', 'Defecto Mayor', 'Minúsculo', 'Poder Temporal', 'Tendencia a la Aclimatación'],
  'Inferioridades Mágicas Menores (dan 1 punto)': ['Aguante Reducido', 'Ataque Reducido', 'Daño Reducido', 'Defensa Reducida', 'Iniciativa Reducida', 'Defecto Menor', 'Fatiga Reducida', 'Gestos Limitados', 'Habilidades Mermadas', 'Habla Limitada', 'Movimiento Reducido', 'Poder Reducido', 'Poderes Mermados', 'Vulnerable a las Carencias']}

def s4():
    B = [{'h': 'Cualidades e Inferioridades'}]
    B += bl(cat(R(47, 'Al igual que todos los personajes', 'Cualidades Mágicas Mayores')))
    B += [{'c': 'Las Cualidades e Inferioridades del libro'},
          {'n': 'El texto de cada Cualidad e Inferioridad (pp. 46-52) está en el asistente de creación de criaturas mágicas (Cualidades e Inferioridades) y, sus Virtudes y Defectos, en el compendio: #virtudes-defectos. Aquí van solo sus nombres y las reglas de Tamaño con sus tablas.'}]
    for k, v in NOMBRES.items(): B += [{'f': k}, {'l': v}]
    B += [{'c': 'Gigantesco'}]
    B += bl(R(47, 'Gigantesco: El Tamaño', '=Tamaño'))
    B += [tabla('Gigantesco', ['Tamaño', 'Incremento al Tamaño', 'Bono a la Fuerza', 'Penalización a la Rapidez'], [
        ['-11 o menos', '+5', '+10', '-5'], ['-6 a -10', '+4', '+8', '-4'], ['-2 a -5', '+3', '+6', '-3'], ['+1 a -1', '+2', '+4', '-2'], ['+2 o más', '+1', '+2', '-1']])]
    B += bl(cat(R(47, 'Si el personaje tiene otras Virtudes', None), R(48, 'Esta Cualidad se puede escoger', 'Maestría de la Fatiga')))
    B += [{'c': 'Minúsculo'}]
    B += bl(R(52, 'Minúsculo: El tamaño', '=Tamaño'))
    B += [tabla('Minúsculo', ['Tamaño', 'Reducción al Tamaño', 'Penalización a la Fuerza', 'Bono a la Rapidez'], [
        ['-10 o menos', '-5', '-10', '+5'], ['-5 a -9', '-4', '-8', '+4'], ['-1 a -4', '-3', '-6', '+3'], ['+2 a 0', '-2', '-4', '+2'], ['+3 o más', '-1', '-2', '+1']])]
    B += bl(cat(R(52, 'Si el personaje tiene otras Virtudes o Defectos', None), R(53, 'elige Minúsculo dos veces', 'Poder Temporal')))
    B += [{'c': 'Temperaturas Ambientales'},
          {'n': 'Recuadro de los Defectos Sensibilidad al Frío y Sensibilidad al Calor (p. 63): la escala va del calor al frío. Las descripciones se colocan en el orden del recuadro del libro.'},
          tabla('Temperaturas Ambientales', ['Paso', 'Nombre', 'Descripción'], TEMP)]
    return B

# ---------------------------------------------------------------- 5. Habilidades nuevas y modificadas
def s5():
    B = [{'h': 'Habilidades nuevas y modificadas'}]
    L = pag(64)
    sl = lambda a, b: parrafos(L[a:b])
    B += [{'c': 'Manejo de animales'}] + bl(sl(84, 100))
    B += [{'c': 'Meditación mágica*'}] + bl(sl(101, 104)) + bl(sl(104, 109))
    B += [{'l': [uno(sl(110, 119)), uno(sl(120, 128))]}] + bl([uno(sl(128, 142))]) + bl(sl(142, 146))
    j = idx(64, 'Resistencia a (Forma)')
    B += [{'c': 'Resistencia a (Forma)*'}]
    B += bl(cat(parrafos(L[j + 1:idx(64, '=Temperaturas Ambientales', j)]), R(65, 'y como se describe', 'Avance')))
    HS = r'(?<=[.)]) (?=(?:Conocimiento Mágico|Don de Gentes|Embaucar|Empatía Animal|Encanto|Enseñanza|Etiqueta|Intriga|\(Lenguaje\)|Liderazgo|Manejo de Animales|Regatear|Socializar):)'
    hs = []
    for x in cat(R(65, 'Cuando una persona se convierte', 'Habilidades Sociales y Seres Mágicos'), R(66, 'Por último, tal y como se indica', 'Transformación')): hs += re.split(HS, x)
    B += [caja('Habilidades Sociales y Seres Mágicos', hs)]
    return B

# ---------------------------------------------------------------- 6. Avance y Transformación
def s6():
    B = [{'h': 'Avance'}]
    B += bl(R(65, 'Para los personajes mágicos, el avance', 'Cuando una persona se convierte'))
    B += [{'h': 'Transformación'}]
    L = pag(66)
    i, j = idx(66, 'Este es el término que se utiliza'), idx(66, '=Puntos de experiencia: 0')
    B += bl(parrafos(L[i:j]))
    PX = []
    k = j
    ids = [m for m in range(j, len(L)) if L[m].startswith('Puntos de experiencia:')]
    ids.append(idx(66, 'Los personajes mágicos también pueden consumir vis'))
    for a, b in zip(ids, ids[1:]):
        PX.append([L[a].split(':')[1].strip(), uno(parrafos(L[a + 1:b]))])
    B += [tabla('Puntos de experiencia necesarios para cada tipo de Cualidad', ['Puntos de experiencia', 'Resultado'], PX)]
    B += bl(cat(parrafos(L[ids[-1]:idx(66, '=Aclimatación')])))
    B += [caja('Cualidades Mágicas y Guiones de Iniciación', R(66, 'Se pueden enseñar Cualidades Mágicas nuevas', 'Cualidades Mágicas y'))]
    return B

# ---------------------------------------------------------------- 7. Aclimatación
def s7():
    B = [{'h': 'Aclimatación'}]
    B += bl(R(66, 'Los personajes mágicos se nutren', 'Se pueden enseñar'))
    B += bl(R(67, 'El método a elegir', '=Auras'))
    B += [{'c': 'Auras'}]
    B += bl(R(67, 'Si un personaje mágico vive', 'Fuerza mínima del aura'))
    B += [tabla('Fuerza mínima del aura para evitar la Aclimatación', ['Puntuación de Poder', 'Siempre dentro', 'La mitad del tiempo', 'Visitas frecuentes'], [
        ['0', '1', '5', '8'], ['1-5', '1', '6', '9'], ['6-10', '2', '7', '10'], ['11-15', '3', '8', '-'], ['16-20', '4', '9', '-'], ['21-25', '5', '10', '-'],
        ['26-30', '6', '-', '-'], ['31-35', '7', '-', '-'], ['36-40', '8', '-', '-'], ['41-45', '9', '-', '-'], ['46-50', '10', '-', '-'], ['51+', '-', '-', '-']])]
    B += bl(R(67, 'Para poder considerarse', '=Efectos'))
    B += [{'c': 'Efectos'}]
    B += bl(R(67, 'Los personajes mágicos también pueden proteger', 'Estaciones al año'))
    B += [tabla('Estaciones al año', ['Nivel del efecto o puntuación de poder', 'Efecto constante', 'Efecto habitual', 'Efecto ocasional'], [
        ['0', '-', '-', '-'], ['1-10', '4', '-', '-'], ['11-20', '3', '-', '-'], ['21-30', '2', '4', '-'], ['31-40', '1', '2', '4'], ['41-50', '1', '1', '2'], ['51+', '1', '1', '1']])]
    B += bl(R(67, 'Al final de cada año', None))
    B += [{'c': 'Vis'}]
    B += bl(R(68, 'Los personajes mágicos pueden consumir vis', 'Rasgos Esenciales'))
    d0 = idx(68, 'Rasgos Esenciales')
    B += [{'c': 'Consumo de Vis'}]
    B += bl(R(68, 'Cuando un personaje mágico evita la Aclimatación', '=Tirada Resultado', desde=d0))
    B += [tabla('Consumo de Vis', ['Tirada', 'Resultado'], [
        ['0', 'Tira para ver si pifias, por lo demás, no hay efectos secundarios'], ['2-4', 'Sin efecto'], ['5-6', 'Efecto secundario (negativo)'],
        ['7-8', 'Efecto secundario (positivo)'], ['9', 'Especial o relato'], ['10+', 'Transformación']])]
    for x in R(68, 'Pifia: El personaje gana', 'Consumo de Vis', desde=d0): B += bl(re.split(r'(?<=[.)]) (?=(?:Efecto Secundario|Especial o Relato|Transformación): )', x))
    return B

# ---------------------------------------------------------------- 8. Rasgos Esenciales
def s8():
    B = [{'h': 'Rasgos Esenciales'}]
    B += bl(R(68, 'Parte del poder del reino Mágico', 'Cuando un personaje mágico evita'))
    return B

CORTES = ['Todos los animales mágicos tienen sus', 'Aunque los personajes mágicos que tienen El Don', 'Los personajes con la Cualidad Dotado', 'Muchos Rasgos Esenciales describen']
def corta(B):
    out = []
    for b in B:
        if isinstance(b.get('p'), str):
            ps = [b['p']]
            for c in CORTES:
                ps = [y for x in ps for y in re.split(r'(?<=[.)]) (?=' + re.escape(c) + ')', x)]
            out += [{'p': x} for x in ps]
        else: out.append(b)
    return out

def main():
    for x in SEC: pass
    sec('b-creacion', 'Creación y concepto', '38-42', s1())
    sec('b-estacion', 'Estación y Poder', '42-46', s2())
    sec('b-poderes', 'Poderes Mágicos', '45-46', s3())
    sec('b-cualidades', 'Cualidades e Inferioridades', '46-52', s4())
    sec('b-habilidades', 'Habilidades nuevas', '63-65', s5())
    sec('b-avance', 'Avance y Transformación', '64-66', s6())
    sec('b-aclimatacion', 'Aclimatación', '65-67', s7())
    sec('b-rasgos', 'Rasgos Esenciales', '67', s8())
    for x in SEC: x['bloques'] = corta(x['bloques'])
    out = {'fuente': '«Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games)', 'sec': SEC}
    d = os.path.join(RAIZ, 'data', 'rm-b.json')
    with open(d, 'w', encoding='utf8', newline='\n') as f: json.dump(out, f, ensure_ascii=False, indent=1); f.write('\n')
    print('rm-b.json:', len(SEC), 'pestañas,', sum(len(s['bloques']) for s in SEC), 'bloques')

if __name__ == '__main__': main()

# ---------------------------------------------------------------- compendio: entradas de «Virtudes y Defectos nuevos y modificados» (PDF 55-63)
TIPO = re.compile(r'^(Mayor|Menor|Gratuita|Especial|Libre)(, ?[A-Za-zéóíáúñ ]+)?$')
def entradas(paginas):
    """{nombre: (tipo, [párrafos])} de las entradas de Virtudes y Defectos de esas páginas (título, línea «Mayor, General», texto)"""
    out, ult = {}, None
    for p in paginas:
        L = [l.strip() for l in pag(p)]
        k = 0
        while k < len(L):
            if k + 1 < len(L) and L[k] and TIPO.match(L[k + 1]) and not L[k].endswith(('.', ',')):
                ult = (L[k], L[k + 1]); out[ult[0]] = [L[k + 1], []]; k += 2; continue
            if k + 2 < len(L) and L[k] and L[k + 1] and TIPO.match(L[k + 2]) and L[k + 1][:1].islower() or (k + 2 < len(L) and L[k] and TIPO.match(L[k + 2]) and L[k + 1].startswith(('de Ser', 'mágico', 'de Terreno'))):
                ult = (L[k] + ' ' + L[k + 1], L[k + 2]); out[ult[0]] = [L[k + 2], []]; k += 3; continue
            if ult and L[k] and not re.fullmatch(r'\d+', L[k]): out[ult[0]][1].append(L[k])
            k += 1
    return {n: (t, parrafos(ls)) for n, (t, ls) in out.items()}
