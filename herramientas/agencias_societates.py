"""El Apéndice «Agencias» de «Casas de Hermes: Societates» (pp. 193-198) para la página «Agencias» (js/app/saga/agencias.js):
data/agencias.json.

  python -X utf8 herramientas/agencias_societates.py

Lee libros/es/hoh-s.pdf con pdftotext (orden de lectura), páginas 194 a 199 del PDF (la impresa es una menos); la última
página lleva además el texto de la contracubierta, que no se toma. El PDF deja párrafos a medias entre páginas, mete un recuadro
en medio de un párrafo y desordena las tablas en columnas: cada trozo va por su línea de principio, el párrafo cortado se une y
las dos tablas (Resistencia y Encargos) están hechas a mano con los valores del libro.
Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G
import flambeau_societates as FL

RAIZ = G.RAIZ
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-s.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'agencias.json')
FUENTE = FL.FUENTE
F = G.F

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '194', '-l', '199', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    L = [l.rstrip() for l in t.replace('\x0c', '\n').split('\n')]
    L = [l for l in L if l.strip() and l.strip() != 'CAPÍTULO' and not re.fullmatch(r'\d{3}', l.strip())]
    fin = next(i for i, l in enumerate(L) if l.startswith('En la Orden de Hermes hay cuatro Casas'))
    L = L[:fin]
    out, i = [], 0
    while i < len(L):
        if L[i].strip() == 'Reclutar agentes en la crea-' and L[i + 1].strip() == 'ción del personaje':
            out.append('Reclutar agentes en la creación del personaje'); i += 2; continue
        out.append(L[i]); i += 1
    return out

def ix(L, txt, desde=0):
    return next(i for i in range(desde, len(L)) if L[i].strip().startswith(txt))

def rng(L, a, b=None):
    i = ix(L, a)
    return L[i:(ix(L, b, i + 1) if b else len(L))]

def formula(L, a, n):
    i = ix(L, a)
    return F + ' '.join(x.strip() for x in L[i:i + n])

def lista_de(p, inicios):
    pos = [p.index(s) for s in inicios]
    assert pos == sorted(pos)
    return [p[a:b].strip().rstrip(';').strip() for a, b in zip(pos, pos[1:] + [len(p)])]

CAB = ('Agentes bajo el control directo de un superior', 'Agentes como intermediarios', 'Diseñar agentes', 'Reclutar agentes en la creación del personaje',
       'Reclutar agentes en un relato', 'Utilizar a los agentes', 'La Resistencia de los agentes', 'Disponibilidad de los agentes', 'Mantener a los agentes', 'La otra cara de la moneda')

def bloques(lineas, H=CAB):
    B = []
    for p in G.parrafos(lineas, H):
        if p in H: B.append({'c': p})
        elif p.startswith(F): B.append({'f': p[len(F):].strip()})
        else: B.append({'p': p})
    return B

def junta(B):
    out = []
    for b in B:
        if out and isinstance(b.get('p'), str) and b['p'][:1].islower() and isinstance(out[-1].get('p'), str): out[-1]['p'] += ' ' + b['p']
        else: out.append(b)
    return out

RES = {'tabla': {'t': 'Tabla de Resistencia de los agentes: clase social', 'cab': ['Clase social', 'Resistencia', 'Ejemplos'], 'filas': [
    ['Virtud mayor de estatus social', '3', 'Boina Roja, Magister in Artibus, Noble Hacendado*.'],
    ['Virtud menor de estatus social', '1', 'Aprendiz Fracasado, Caballero, Capitán Mercenario*, Custos, Letrado, Monje Mendicante, Noble Menor, Sacerdote, Sabio.'],
    ['Virtud gratuita de estatus social (salvo Magus Hermético)', '0', 'Artesano, Campesino, Errante, Habitante de la Alianza, Mercader.'],
    ['Defecto menor de estatus social', '-1', 'Criminal Marcado, Jefe de Banda*, Renegado.'],
    ['Defecto mayor de estatus social', '-3', 'Extranjero, Forajido.']], 'nota': '* También debe tener subalternos (ver «Recursos», más abajo en esta misma tabla).'}}
MOD = {'tabla': {'t': 'Tabla de Resistencia de los agentes: modificadores (el agente es fácilmente sobornable si tiene…)', 'cab': ['Virtudes o Defectos', 'Modificador', 'Ejemplos'], 'filas': [
    ['Defectos mayores que pueden incomodar al superior', '-3', 'Atormentado por Entidad Sobrenatural, Contienda, Enemigos, Licántropo.'],
    ['Defectos menores que pueden incomodar al superior', '-1', 'Favores, Infame, Oveja Negra, Pasado Diabolista, Protegido, Secreto Oscuro.'],
    ['Defecto menor utilizado por el personaje para coaccionar al agente', '-6*', 'El superior ha secuestrado al Protegido o al Amor Verdadero del agente, o lo está chantajeando con su Secreto Oscuro, Pasado Diabolista o con otra cosa (Chantaje).']],
    'nota': '* El agente odia al superior, que gana el Defecto Subordinados Complicados solo para este agente.'}}
REC = {'tabla': {'t': 'Tabla de Resistencia de los agentes: recursos', 'cab': ['Recurso', 'Modificador', 'Ejemplos'], 'filas': [
    ['Habilidad extraordinaria: la puntuación de la Habilidad principal es de seis o más.', '+1', ''],
    ['Habilidad excepcional: la puntuación de la Habilidad principal es de ocho o más.', '+3', ''],
    ['Virtud menor general o sobrenatural.', '+1', 'Cambiapieles, Chismoso, Contactos Sociales, Influencia Política, Protección, Sensibilidad a la Magia.'],
    ['Virtud mayor general o sobrenatural.', '+3', 'Fascinación, Fe Verdadera, Rico.'],
    ['Sirve a una alianza rival.', '+9', ''],
    ['Subalternos.', '+1', 'Hasta media docena de personas, incluidos agentes y mercenarios.'],
    ['Muchos subalternos.', '+3', 'Hasta dos docenas de personas, incluidos agentes y mercenarios.'],
    ['Defecto menor útil.', '+1', 'Amigo Feérico, Compañero Animal Mágico, Fisgón, Mentor.'],
    ['Tiene más de tres recursos de esta tabla.', '+6', ''], ['Tiene más de seis recursos de esta tabla.', '+9', ''],
    ['Mínimo: la Resistencia de un futuro agente no puede ser menor que uno.', '', '']],
    'nota': 'Ejemplos: Aelfric es un Jefe de Banda con media docena de subalternos, por lo que tiene un nivel de Resistencia de cero. Godfroi es un Mercader con Influencia Política, por lo que tiene un nivel de Resistencia de +1.'}}
ENC = {'tabla': {'t': 'Encargos para los agentes', 'cab': ['Encargo', 'Factor de dificultad para la tirada de persuasión', 'Ejemplo'], 'filas': [
    ['Proporcionar información no sensible que se obtiene fácilmente.', '3', 'Transmitir los rumores que circulan en la plaza del pueblo sobre lo que pasó ayer.'],
    ['Proporcionar información sensible que es difícil de conseguir.', '6', 'Averiguar la dirección de la amante del obispo.'],
    ['Proporcionar información secreta que solo conocen unos pocos.', '9', 'Conocer la identidad de los nobles que forman parte de la camarilla diabólica del duque.'],
    ['Realizar una tarea fácil (factor de dificultad de seis).', '3', 'Convencer a un mercader para que le dé un pasaje a un magus con el Don Estridente.'],
    ['Realizar una tarea difícil (factor de dificultad de doce).', '6', 'Robar un anillo del dedo de una dama.'],
    ['Realizar una tarea impresionante (factor de dificultad de dieciocho).', '9', 'Matar al príncipe y que parezca que ha sido un accidente.']], 'nota': None}}
TIEMPO = {'tabla': {'t': 'Modificadores al factor de dificultad de la tirada de persuasión: tiempo disponible para hacer el encargo', 'cab': ['Tiempo disponible', 'Modificador'], 'filas': [
    ['Unas semanas.', '+0'], ['Unos días.', '+1'], ['Ese mismo día.', '+3']], 'nota': None}}
RIESGO = {'tabla': {'t': 'Modificadores al factor de dificultad de la tirada de persuasión: riesgo asociado', 'cab': ['Riesgo asociado', 'Modificador', 'Ejemplo'], 'filas': [
    ['No supone ningún riesgo (dado simple).', '+0', 'Entregar un paquete a un comerciante.'],
    ['Pone en riesgo su reputación o queda en ridículo (dado de estrés con un dado de pifia).', '+1', 'Llevarle una prostituta a un comerciante.'],
    ['Puede acabar herido o en la cárcel (dado de estrés con tres dados de pifia).', '+3', 'Hacer llegar una amenaza a un comerciante acaudalado.'],
    ['Puede acabar muerto (dado de estrés con cinco dados de pifia).', '+6', 'Hacer llegar una amenaza a un obispo en su propio palacio.']], 'nota': None}}

def main():
    L = leer()
    S = []
    # ---- los agentes
    ej_i = ix(L, 'Ejemplo: Carolus tiene muchos agentes')
    dis = rng(L, 'No hace falta que los jugadores', 'Ejemplo: Carolus tiene')
    lin = [x for x in dis]
    B = bloques(rng(L, 'Los magi suelen tener redes', 'Diseñar agentes')[:0] + L[ix(L, 'Los magi suelen tener'):ix(L, 'Número máximo de agentes')])
    B.append({'f': 'Número máximo de agentes: ' + L[ix(L, '[2 x (Presencia')].strip()})
    B += bloques(L[ix(L, 'Agentes como intermediarios'):ix(L, 'Diseñar agentes')])
    B.append({'c': 'Diseñar agentes'})
    p = bloques(dis)
    B += p[:-1] if False else p
    B += bloques(L[ej_i:ix(L, 'Introducir las agencias parcialmente')])
    B += bloques([L[ix(L, 'económicos prestados')]] + [L[ix(L, 'con sus agentes en lugar de emplear')]])
    B.append({'caja': 'Introducir las agencias parcialmente', 'p': [x for x in G.parrafos([L[ix(L, 'Algunos grupos de juego prefieren')]])]})
    k = next(i for i, b in enumerate(B) if str(b.get('p', '')).startswith('un nombre;'))
    B[k:k + 1] = [{'l': lista_de(B[k]['p'], ['un nombre', 'una Virtud o un Defecto de estatus social', 'un Compromiso, que es', 'una lista de recursos'])}]
    B = junta(B)
    S.append({'id': 'agentes', 'n': 'Agentes y superiores', 'pags': '193-194', 'bloques': B})
    # ---- reclutar
    t = L[ix(L, 'Reclutar agentes en la creación'):ix(L, 'Utilizar a los agentes')]
    imp = formula(L, 'Impresionar a un futuro agente:', 3)
    t = [x for x in t if not x.startswith('Impresionar a un futuro agente:') and not x.startswith('Presencia + Liderazgo – penalización') and not x.startswith('Factor de dificultad 6') and not x.startswith('dado de estrés versus')]
    # el párrafo que corta la página: «…como por ejemplo» + «salvar la vida…»
    t = [x for x in t if x.strip() != '194']
    B = bloques(t)
    i = next(k for k, b in enumerate(B) if str(b.get('p', '')).startswith('Si la tirada falla, el superior no consigue'))
    B.insert(i, {'f': imp[len(F):].strip()})
    S.append({'id': 'reclutar', 'n': 'Reclutar agentes', 'pags': '194-195', 'bloques': junta(B)})
    # ---- utilizar
    u = L[ix(L, 'Utilizar a los agentes'):ix(L, 'Mantener a los agentes')]
    per = formula(L, 'Tirada de persuasión:', 4)
    u = [x for x in u if not (x.startswith('Tirada de persuasión:') or x.startswith('Comunicación + Encanto') or x.startswith('dado de estrés versus') or x.startswith('Factor de dificultad (ver tabla'))]
    # separar lo que es texto: hasta «Una vez más» (p. 195-196), tablas, ejemplo y disponibilidad
    u = L[ix(L, 'Utilizar a los agentes'):ix(L, 'Tabla de Resistencia de los agentes')]
    u = [x for x in u if not (x.startswith('Tirada de persuasión:') or x.startswith('Comunicación + Encanto') or x.startswith('dado de estrés versus') or x.startswith('Factor de dificultad (ver tabla'))]
    ej = [L[ix(L, 'Ejemplo: Carolus necesita tomar prestado')], L[ix(L, 'menor. Para este encargo recurre')], L[ix(L, 'Suponiendo que consiga esta tirada')]]
    dd = L[ix(L, 'Disponibilidad de los agentes'):ix(L, 'Mantener a los agentes')]
    u = [x for x in u if not x.startswith('Ejemplo: Carolus necesita tomar prestado')]
    B = bloques(u)
    i = next(k for k, b in enumerate(B) if str(b.get('p', '')).startswith('Suponiendo que el agente acepte'))
    B.insert(i, {'f': per[len(F):].strip()})
    B += [RES, MOD, REC, ENC, TIEMPO, RIESGO]
    B += bloques(ej)
    B += bloques(dd)
    S.append({'id': 'utilizar', 'n': 'Utilizar a los agentes', 'pags': '195-197', 'bloques': junta(B)})
    # ---- mantener
    m = L[ix(L, 'Mantener a los agentes'):]
    m = [x for x in m if x.strip() != '198']
    # 169 + 172 son un mismo párrafo cortado por «La otra cara de la moneda»
    a = ix(m, 'Los favores son una forma eficaz'); b = ix(m, 'La otra cara de la moneda'); c = ix(m, 'de agencia puede variar')
    m2 = m[:b] + m[c:] + m[b:c]
    B = bloques(m2)
    S.append({'id': 'mantener', 'n': 'Mantener a los agentes', 'pags': '197-198', 'bloques': junta(B)})
    return S

def vuelca(S):
    for s in S:
        print('=====', s['id'], s['pags'])
        for b in s['bloques']:
            k = list(b.keys())[0]; v = b[k]
            if k == 'l': v = ' || '.join(x[:40] for x in v)
            print(k, '|', str(v)[:110], ('…' + str(v)[-50:]) if isinstance(v, str) and len(v) > 170 else '')

if __name__ == '__main__':
    S = main()
    if '--ver' in sys.argv: vuelca(S)
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump({'fuente': FUENTE, 'sec': S}, f, ensure_ascii=False, separators=(',', ':')); f.write('\n')
    print('escrito', SALIDA, os.path.getsize(SALIDA), [(x['id'], len(x['bloques'])) for x in S])
