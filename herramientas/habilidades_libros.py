"""Guía de Habilidades: añade a data/habilidades.json las Habilidades de los libros que faltaban y las ampliaciones de las que ya estaban.

Los datos (qué Habilidad, de qué libro y página, y dónde empieza y acaba su texto) están en herramientas/habilidades_libros.json:
 - "nuevas":  Habilidades que la guía no tenía. Campos del catálogo: n (nombre del libro), web (nombre con que la ficha guarda la Habilidad), tipo, ast (asterisco),
              acel (acelerada), esp (especialidades que sugiere el libro), car, df ([[texto, dificultad]]), lib (libro, apartado y página; sale en la guía).
 - "ampliaciones": lo que otro libro añade a una Habilidad que ya existe: hab (nombre del catálogo o de la ficha), lib, esp (especialidades nuevas) y el texto.
El texto de cada entrada es, o bien "desc" (escrito a mano: libros solo en inglés, traducidos), o bien un fragmento literal del PDF
(en varios trozos, "partes": [{desde, hasta, quita?}], si el libro intercala cuadros; libros/es/<libro>.pdf o libros/en/<libro>.pdf, con pdftotext): "src" ("es/hoh-mc"), "desde" y "hasta" (expresiones regulares: el texto va desde el primer «desde» hasta el primer «hasta»
que le sigue, sin incluirlo), "quita" (expresiones que se borran del fragmento: cuadros laterales, cabeceras), "anade" (texto escrito a mano que se pega detrás: fórmulas del libro cuya tabla sale desordenada del PDF) y "n_desde" (el que cuenta, si el «desde» sale varias veces).

Es idempotente: una "nueva" ya presente (por nombre) no se repite, y una ampliación se fusiona por (Habilidad, libro): se actualiza, no se duplica.
Las Habilidades ya existentes no se tocan salvo para añadirles "ampliaciones" y sus especialidades.

  python -X utf8 herramientas/habilidades_libros.py            (reescribe data/habilidades.json)
  python -X utf8 herramientas/habilidades_libros.py --prueba   (no escribe: enseña lo que haría y los textos)

Textos de «Casas de Hermes», «Reinos de Poder», «Magia Antigua», «Magia Limítrofe», etc. (Atlas Games / Holocubierta Ediciones; ArM5, licencia CC BY-SA 4.0): se copian del libro con su cita (campo lib)."""
import json, os, re, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
HAB = os.path.join(RAIZ, 'data', 'habilidades.json')
DATOS = os.path.join(AQUI, 'habilidades_libros.json')
_PDF = {}
PAGS = []
LARGO = 300 if '--largo' not in sys.argv else 100000


def pdf(src):
    """Texto de libros/<idioma>/<libro>.pdf (pdftotext, UTF-8), con las páginas separadas por \\f."""
    if src not in _PDF:
        ruta = os.path.join(RAIZ, 'libros', src.split('/')[0], src.split('/')[1] + '.pdf')
        _PDF[src] = subprocess.run(['pdftotext', '-enc', 'UTF-8', ruta, '-'], capture_output=True, check=True).stdout.decode('utf8').replace('\r', '')
    return _PDF[src]


def limpia(t):
    """Quita números de página y cabeceras sueltas, y rehace los párrafos: una línea que no acaba en puntuación sigue en la siguiente."""
    t = re.sub(r'\s*\bCAPÍTULO\b\s*', '\n', t.replace('\f', '\n'))
    lin = [l.strip() for l in t.split('\n')]
    lin = [l for l in lin if l and not re.fullmatch(r'\d{1,3}', l) and l not in ('CAPÍTULO', 'CHAPTER')]
    out = []
    for l in lin:
        if out and re.search(r'[a-záéíóúñ]-$', out[-1]) and re.match(r'^[a-záéíóúñ]', l):
            out[-1] = out[-1][:-1] + l  # palabra partida con guion al final de línea
        elif out and not re.search(r'[.:;?!)»”"]$', out[-1]) and not re.match(r'^(\d|•|-)', l):
            out[-1] += ' ' + l
        else:
            out.append(l)
    return '\n'.join(out)


def fragmento(e):
    return limpia(crudo(e))


def crudo(e):
    if 'partes' in e:  # varios trozos del mismo libro, en orden (el libro intercala cuadros laterales)
        junto = '\n'.join(crudo(dict(p, src=p.get('src', e['src']))) for p in e['partes'])
        for q in e.get('quita', []):
            junto = re.sub(q, '', junto, flags=re.S)
        return junto
    t = pdf(e['src'])
    ms = list(re.finditer(e['desde'], t))
    if not ms:
        raise SystemExit('No encuentro «%s» en %s (%s)' % (e['desde'], e['src'], e.get('n') or e.get('hab')))
    ini = ms[e.get('n_desde', 0)].start()
    m = re.search(e['hasta'], t[ini + 1:])
    if not m:
        raise SystemExit('No encuentro el final «%s» en %s (%s)' % (e['hasta'], e['src'], e.get('n') or e.get('hab')))
    cuerpo = t[ini:ini + 1 + m.start()]
    PAGS.append((e['src'], t[:ini].count('\f') + 1, t[:ini + 1 + m.start()].count('\f') + 1))
    for q in e.get('quita', []):
        cuerpo = re.sub(q, '', cuerpo, flags=re.S)
    return cuerpo


def texto(e):
    del PAGS[:]
    if 'desc' not in e and 'src' not in e:
        return ''
    t = e['desc'] if 'desc' in e else fragmento(e)
    return t + '\n' + e['anade'] if e.get('anade') else t


def impresa(src, p):
    """El número impreso de la página p (1 = primera) del PDF: el último número suelto de esa página."""
    n = re.findall(r'^\s*(\d{1,3})\s*$', pdf(src).split('\f')[p - 1], re.M)
    return n[-1] if n else '?'


def paginas():
    return '; '.join('%s %d(%s)-%d(%s)' % (s, a, impresa(s, a), b, impresa(s, b)) for s, a, b in PAGS)


def norm(s):
    import unicodedata
    return re.sub(r'[^a-z0-9]+', '-', ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')).strip('-')


def main():
    prueba = '--prueba' in sys.argv
    hab = json.load(open(HAB, encoding='utf8'))
    datos = json.load(open(DATOS, encoding='utf8'))
    lista = hab['hab']
    por_nombre = {}
    for x in lista:
        por_nombre[norm(x['n'])] = x
        por_nombre.setdefault(norm(x['web']), x)
    nuevas = amplia = 0
    for e in datos.get('nuevas', []):
        if norm(e['n']) in por_nombre:
            continue
        x = {'n': e['n'], 'web': e['web'], 'tipo': e['tipo'], 'ast': bool(e.get('ast'))}
        if e.get('acel'):
            x['acel'] = True
        x['desc'] = texto(e)
        x['esp'] = e.get('esp', [])
        for k in ('car', 'df', 'tabla', 'dado'):
            if k in e:
                x[k] = e[k]
        x['lib'] = e['lib']
        lista.append(x)
        por_nombre[norm(x['n'])] = x
        por_nombre.setdefault(norm(x['web']), x)
        nuevas += 1
        if prueba:
            print('NUEVA', x['n'], '|', x['lib'], '| pdf', paginas(), '\n   ', x['desc'][:LARGO].replace('\n', ' / '))
    for e in datos.get('ampliaciones', []):
        x = por_nombre.get(norm(e['hab']))
        if not x:
            raise SystemExit('Ampliación de una Habilidad que no existe: ' + e['hab'])
        a = {'lib': e['lib']}
        t = texto(e)
        if t:
            a['desc'] = t
        if e.get('esp'):
            a['esp'] = e['esp']
        for k in ('df', 'tabla'):
            if k in e:
                a[k] = e[k]
        ya = x.setdefault('ampliaciones', [])
        for i, y in enumerate(ya):
            if y['lib'] == a['lib']:
                if y != a:
                    ya[i] = a
                    amplia += 1
                break
        else:
            ya.append(a)
            amplia += 1
        if prueba:
            print('AMPLÍA', x['n'], '|', a['lib'], '| pdf', paginas(), '\n   ', a.get('desc', '(solo especialidades: %s)' % ', '.join(a.get('esp', [])))[:LARGO].replace('\n', ' / '))
    hab['v'] = 3
    print('Nuevas: %d · ampliaciones: %d · total: %d' % (nuevas, amplia, len(lista)))
    if not prueba:
        with open(HAB, 'w', encoding='utf8', newline='') as f:
            json.dump(hab, f, ensure_ascii=False, separators=(',', ':'))
            f.write('\r\n')


if __name__ == '__main__':
    main()
