"""La Casa Mercere de «Casas de Hermes: Castas» (cap. 3, pp. 86-116) para la página «Casa Mercere» de Ayudas de juego
(js/app/saga/mercere.js): data/mercere.json, y la descripción de la Virtud «Sangre de los Héroes» en data/ayudas.json.

  python -X utf8 herramientas/mercere_castas.py

Lee libros/es/hoh-tl.pdf con pdftotext (orden de lectura), páginas 87 a 140 del PDF (la impresa es una menos). Solo se toman las
reglas y su texto, tal cual lo dice el libro (la historia de la Casa, de Mercere y de los linajes, los hechizos y las Virtudes y
Defectos, que ya están en sus catálogos, no están). Los recuadros (CAJAS) el PDF los mete en medio del texto: se sacan antes de unir
los párrafos y se ponen detrás del párrafo donde empiezan. Los párrafos que el PDF corta en líneas sueltas (dos columnas) se unen.
Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guernicus_castas as G

RAIZ = G.RAIZ
SALIDA = os.path.join(RAIZ, 'data', 'mercere.json')
F, VINETA = G.F, G.VINETA

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '87', '-l', '140', G.PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.rstrip() for l in t.replace('\x0c', '\n').split('\n')]

def quita(L, desde, hasta=None):
    """quita de L las líneas que van de la que empieza por «desde» hasta la que empieza por «hasta» (incluida)"""
    i = next(k for k, x in enumerate(L) if x.strip().startswith(desde))
    j = i if hasta is None else next(k for k in range(i, len(L)) if L[k].strip().startswith(hasta))
    return L[:i] + L[j + 1:]

def caja(L, n, titulo, cuerpo, antes=None):
    """saca el recuadro «titulo» (la línea del título y las líneas que empiezan por cada prefijo de «cuerpo»); en el texto deja la marca ⟦n⟧
    donde estaba el título, o delante de la línea que empieza por «antes»: el recuadro se pone detrás del párrafo que lleve la marca"""
    i = next(k for k, x in enumerate(L) if x.strip() == titulo)
    L = L[:i] + L[i + 1:]
    cj = []
    for pre in cuerpo:
        k = next(k for k, x in enumerate(L) if x.strip().startswith(pre))
        cj.append(L[k].strip()); L = L[:k] + L[k + 1:]
    if antes:
        i = next(k for k, x in enumerate(L) if x.strip().startswith(antes))
    L = L[:i] + ['⟦%d⟧' % n] + L[i:]
    return L, {'caja': titulo, 'raw': cj}

def parrafos(L, cabezas=(), cajas=()):
    L = [x for x in L if not re.fullmatch(r'\s*(8[6-9]|1[01]\d)\s*', x)]   # números de página
    P = G.parrafos(L, cabezas)
    B = []
    for p in P:
        m = re.findall(r'⟦(\d+)⟧', p)
        p = re.sub(r'\s+', ' ', re.sub(r'\s*⟦\d+⟧\s*', ' ', p)).strip()
        if p: B.append(p)
        for k in m:
            B.append(cajas[int(k)])
    return B

def cuerpo_caja(c):
    """las líneas del recuadro se unen en párrafos"""
    P = G.parrafos(c['raw'])
    return {'caja': c['caja'], 'p': P}

def bloques(B, h=(), c=()):
    out = []
    for p in B:
        if isinstance(p, dict): out.append(cuerpo_caja(p)); continue
        if p in h: out.append({'h': p})
        elif p in c: out.append({'c': p})
        elif p.startswith(F): out.append({'f': p[len(F):].strip()})
        else: out.append({'p': p})
    return out

def junta(B):
    out = []
    for b in B:
        if out and 'l' in b and 'l' in out[-1]: out[-1] = {'l': out[-1]['l'] + b['l']}
        elif out and 'l' in b and isinstance(out[-1].get('p'), str) and out[-1]['p'].startswith('• ') and not out[-1]['p'].startswith('• Requisitos'):
            out[-1] = {'l': [out[-1]['p'][2:]] + b['l']}
        else: out.append(b)
    return out

def lista(B):
    """un párrafo que empieza por «•» con varios puntos: una lista, y «Requisitos» aparte"""
    out = []
    for b in B:
        p = b.get('p')
        if isinstance(p, str) and p.startswith('•'):
            it = [x.strip() for x in p.split('•') if x.strip()]
            if len(it) > 1 and not it[0].startswith('Requisitos'): out.append({'l': it})
            else: out.append({'p': '• ' + it[0]} if len(it) == 1 else {'l': it})
        else: out.append(b)
    return junta(out)

SEC = []
def seccion(id, n, pags, B, **x):
    SEC.append({'id': id, 'n': n, 'pags': pags, 'bloques': B, **x})

def tr(L, a, b):
    i = next(k for k, x in enumerate(L) if x.strip() == a)
    j = next(k for k in range(i + 1, len(L)) if L[k].strip() == b)
    return L[i:j]

CABEZAS = ('Sociedades', 'Mensajeros y heraldos', 'Comerciantes y banqueros', 'Mercenarios y protectores', 'Juglares y tunantes', 'Mercere mágicos', 'Magi mercurianos',
           'Mutantes', 'Otras especialidades', 'Reglas de laboratorio', 'Hechizos Dominados', 'Portales Mercere', 'Reglas Sobre Magia', 'Magia Mutantum', 'Hechizos Mutantum',
           'Compañeros Míticos', 'Personajes Heroicos en la saga', 'Virtudes y Defectos', 'Sangre de Héroes', 'Heroico',
           'Societas Merceris: Los Seguidores de Belin', 'Societas Merceris: Los Ajedrecistas', 'Societas Merceris: Los Boinas Sangrientas', 'Societas Merceris: Los Goliardos',
           'Societas Merceris: El Culto de los Héroes', 'Societas Merceris: Milvi Antiquiti')
HABS = ('Lanzamiento Flexible', 'Lanzamiento Inducido', 'Lanzamiento Ceremonial', 'Lanzamiento Encubierto', 'Lanzamiento Controlado', 'Maestría del Laboratorio',
        'Aprender de los Errores', 'Lanzamiento Vigoroso', 'Lanzamiento Deslocalizado')

def main():
    L = leer()
    # la tabla de habilidades del recuadro de la página 106 (solo títulos sueltos)
    L = quita(L, 'Habilidades Especiales de los Mercere', 'Lanzamiento Inducido')
    # la nota del editor sobre el dinero (va al pie de la página) y la tabla de cambio de vis
    i = next(k for k, x in enumerate(L) if x.strip().startswith('N.d.E.: Aunque durante el Imperio Romano'))
    j = next(k for k in range(i, len(L)) if L[k].strip() == '12 denarios.')
    nde = G.parrafos(L[i:j + 1])
    L = L[:i] + L[j + 1:]
    L = quita(L, 'Alianza 1p (v.t.)', 'Boina Roja Ejemplo')
    cajas = []
    def c(titulo, cuerpo, antes=None):
        nonlocal L
        L, cj = caja(L, len(cajas), titulo, cuerpo, antes); cajas.append(cj)
    c('Listas negras', ['Los Boinas Rojas pueden negarse a censar'])
    c('Notación de la Vis', ['Al realizar un registro de un intercambio'], 'El sistema de intercambio de los Boinas Rojas es muy sencillo')
    c('Usureros', ['Los prestamistas que no se preocupan'])
    c('Plata mágica', ['1208 d.C., Tribunal de Stonehenge'])
    c('Caridad Hermética', ['Las prácticas mercantiles de los Boinas Rojas'], 'Societas Merceris: Los Ajedrecistas')
    c('Prácticas de riesgo', ['Aunque está muy mal visto', '1151 d.C., Tribunal de Transilvania', 'Constantine necesitaba doce', '1179 d.C., Tribunal Tebano'])
    c('Boinas Rojas errantes', ['Como los Boinas Rojas son oficialmente magi', 'a otros magi y puedan ser vistos'], 'Los Boinas Rojas errantes pueden viajar')
    c('El credo de los Goliardos', ['En los buenos dados creo', '– Del “Credo au Ribaut”', '* N. del T.: Texto en francés'])
    c('Posadas medievales', ['Son muy pocas las posadas', 'con el que se anuncian como posadas'], 'Los Boinas Rojas retirados suelen abrir posadas')
    c('Prácticas del Culto', ['El Culto de Mercurio mantiene vivas'])
    c('Los héroes y la magia', ['Los magi del Culto de los Héroes utilizan'], 'Requisitos: Los jugadores que quieran jugar con héroes')
    c('Hechizos de los Milvini', ['Los Milvi Antiquiti han desarrollado'], 'Requisitos: Los magi Milvini')
    for k, x in enumerate(L):   # los títulos de cada Societas llevan un salto delante, para no pegarse al párrafo anterior
        pass
    def cuerpo(*tramos, h=(), cc=()):
        t = []
        for a, b in tramos: t += tr(L, a, b)
        return lista(bloques(parrafos(t, CABEZAS + HABS, cajas), CABEZAS, cc))
    return L, cajas, nde, cuerpo

def arregla(B):
    """guiones de fin de línea que han quedado con un espacio, y la nota del editor sobre el dinero"""
    for b in B:
        for k in ('p', 'f', 'n', 'c', 'h'):
            if isinstance(b.get(k), str): b[k] = re.sub(r'([a-záéíóúñ])- ([a-záéíóúñ])', r'\1\2', b[k])
        if isinstance(b.get('p'), list): b['p'] = [re.sub(r'([a-záéíóúñ])- ([a-záéíóúñ])', r'\1\2', x) for x in b['p']]
        if isinstance(b.get('l'), list): b['l'] = [re.sub(r'([a-záéíóúñ])- ([a-záéíóúñ])', r'\1\2', x) for x in b['l']]
    return B

def pon(B, tras, nuevo):
    i = next(k for k, b in enumerate(B) if isinstance(b.get('p'), str) and b['p'].startswith(tras))
    # tras la caja que pueda ir pegada a ese párrafo no: justo detrás del párrafo
    return B[:i + 1] + nuevo + B[i + 1:]

def partir(B, marca, nuevo_tipo='p'):
    """un elemento de una lista que lleva dentro un párrafo aparte (empieza por «marca»): se saca de la lista"""
    out = []
    for b in B:
        if 'l' in b and any(marca in x for x in b['l']):
            it = []
            resto = None
            for x in b['l']:
                if marca in x:
                    a, r = x.split(marca, 1); it.append(a.strip()); resto = marca + r
                else: it.append(x)
            out.append({'l': it}); out.append({'p': resto})
        else: out.append(b)
    return out

def construye():
    L, cajas, nde, cuerpo = main()
    def sec(id, n, pags, *a, **k):
        seccion(id, n, pags, arregla(cuerpo(*a, **k)))
        return SEC[-1]
    sec('boinas', 'Los Boinas Rojas: mensajeros, protectores y juglares', '88-99', ('Sociedades', 'Societas Merceris: Los Seguidores de Belin'), ('Mercenarios y protectores', 'Societas Merceris: Los Boinas Sangrientas'), ('Juglares y tunantes', 'Societas Merceris: Los Goliardos'))
    s = SEC[-1]
    s['bloques'] = pon(s['bloques'], 'Por tradición, las alianzas suelen pagar', [])
    # la nota del editor va detrás del párrafo del pago
    i = next(k for k, b in enumerate(s['bloques']) if isinstance(b.get('p'), str) and b['p'].startswith('Por tradición, las alianzas suelen pagar'))
    s['bloques'][i]['p'] = s['bloques'][i]['p'].replace('peniques1', 'peniques¹')
    s['bloques'].insert(i + 1, {'n': '¹ ' + nde[0]})
    sec('banca', 'Comerciantes y banqueros', '91-95', ('Comerciantes y banqueros', 'Societas Merceris: Los Ajedrecistas'))
    s = SEC[-1]
    tabla = {'tabla': {'t': 'Tasas de cambio de vis de los Boinas Rojas', 'cab': ['Alianza', 'Boina Roja', 'Ejemplo'], 'filas': [['1p (v.t.)', '1p (v.f.)', '1 de Muto por 1 de Corpus'], ['2p (v.f.)', '1p (v.f.)', '2 de Aquam por 1 de Ignem'], ['2p (v.t.)', '1p (v.t.)', '2 de Intellego por 1 de Creo'], ['4p (v.f.)', '1p (v.t.)', '4 de Vim por 1 de Rego']], 'nota': 'v.t. = vis tenta (de Técnica), v.f. = vis forma (de Forma). Lo que da la alianza y lo que recibe de los Boinas Rojas.'}}
    i = next(k for k, b in enumerate(s['bloques']) if isinstance(b.get('p'), str) and b['p'].endswith('tasas de cambio:'))
    s['bloques'].insert(i + 1, tabla)
    sec('societas', 'Societas Merceris', '90-104', ('Societas Merceris: Los Seguidores de Belin', 'Comerciantes y banqueros'), ('Societas Merceris: Los Ajedrecistas', 'Mercenarios y protectores'), ('Societas Merceris: Los Boinas Sangrientas', 'Juglares y tunantes'),
        ('Societas Merceris: Los Goliardos', 'Mercere mágicos'), ('Societas Merceris: El Culto de los Héroes', 'Mutantes'), ('Societas Merceris: Milvi Antiquiti', 'Otras especialidades'))
    sec('mercere', 'Mercere con El Don, Mercurianos y Mutantes', '99-105', ('Mercere mágicos', 'Societas Merceris: El Culto de los Héroes'), ('Mutantes', 'Societas Merceris: Milvi Antiquiti'), ('Otras especialidades', 'Reglas de laboratorio'))
    sec('lab', 'Reglas de laboratorio', '106-107', ('Reglas de laboratorio', 'Reglas Sobre Magia'), cc=HABS)
    s = SEC[-1]
    sec('mutantum', 'La Magia Mutantum', '107-109', ('Reglas Sobre Magia', 'Hechizos'), ('Hechizos Mutantum', 'Hechizos Mutantum de'))
    s = SEC[-1]
    s['bloques'] = partir(s['bloques'], 'Ten en cuenta que la Virtud Magia Mutantum')
    sec('heroes', 'Héroes y Compañeros Míticos', '110-111', ('Compañeros Míticos', 'Hechizos de Creo Mentem'), ('Virtudes y Defectos', 'Virtudes'), ('Heroico', 'Virtudes'))
    return SEC

if __name__ == '__main__':
    S = construye()
    with open(SALIDA, 'w', encoding='utf-8') as f:
        json.dump({'fuente': G.FUENTE, 'sec': S}, f, ensure_ascii=False, indent=1)
    print('escrito', SALIDA, [(x['id'], len(x['bloques'])) for x in S])
