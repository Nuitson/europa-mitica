"""El Apéndice «Cronología» de «Casas de Hermes: Castas» (p. 152) para la página «Cronología de las Castas» de Ayudas de juego
(js/app/saga/cronologia.js): data/cronologia.json.

  python -X utf8 herramientas/cronologia_castas.py

Lee libros/es/hoh-tl.pdf con pdftotext (orden de lectura), página 153 del PDF (la impresa es una menos). Cada fecha del libro empieza
por un espacio fino y el año; el texto de cada una es el del libro, tal cual. Lo único que no es del libro es a qué Casas toca cada
fecha (el filtro de la página): se saca de los nombres de la propia fecha (CASAS) y se puede revisar a mano en esa tabla.
Texto de «Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0."""
import json, os, re, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(RAIZ, 'libros', 'es', 'hoh-tl.pdf')
SALIDA = os.path.join(RAIZ, 'data', 'cronologia.json')
FUENTE = '«Casas de Hermes: Castas» (Holocubierta Ediciones, 2016; © Trident, Inc. d/b/a Atlas Games), con licencia CC BY-SA 4.0'
FINO = ' '

# palabras de cada fecha que la ponen en una Casa (nombres de la Casa, de sus Primus y de sus magi)
CASAS = {
    'Bonisagus': ['Bonisagus', 'Notatus', 'Jovius', 'Murion', 'Parma Magica'],
    'Guernicus': ['Guernicus', 'Fenicil', 'Magvillus', 'Simprim', 'Bilera'],
    'Mercere': ['Mercere', 'Belin', 'Golias', 'Insatella', 'Harco', 'Boinas Rojas'],
    'Tremere': ['Tremere', 'Umno', 'Poena'],
}
# las Épocas en que se reparten las fechas en la página: [título, primer año]
EPOCAS = [['Antes de la Orden', 0], ['Los Fundadores', 767], ['Tras los Fundadores', 863]]

def leer():
    t = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-f', '153', '-l', '153', PDF, '-'], capture_output=True, check=True).stdout.decode('utf8')
    return [l.rstrip() for l in t.replace('\x0c', '\n').replace('\r', '').split('\n')]

def main():
    L = [l for l in leer() if l.strip() and l.strip() != '152']
    assert L[0].startswith('Apéndice') and L[1].startswith('Esta lista'), L[:2]
    intro, fechas = L[1], []
    for l in L[2:]:
        if l.startswith(FINO):
            fechas.append(l.strip(FINO + ' '))
        else:
            fechas[-1] += ' ' + l          # un párrafo que el PDF corta en líneas
    out = []
    for f in fechas:
        m = re.match(r'^(\d+)(?:\s*–\s*(\d+))?\s+(.*)$', f)
        a, b, t = int(m.group(1)), (int(m.group(2)) if m.group(2) else None), m.group(3)
        casas = [c for c, ps in CASAS.items() if any(p in t for p in ps)]
        out.append({'a': a, **({'b': b} if b else {}), 't': t, 'c': casas})
    assert [e['a'] for e in out] == sorted(e['a'] for e in out)
    D = {'intro': intro, 'fuente': FUENTE, 'pags': '152', 'epocas': [{'n': n, 'a': a} for n, a in EPOCAS], 'fechas': out}
    with open(SALIDA, 'w', encoding='utf8', newline='\n') as f:
        json.dump(D, f, ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'fechas;', {c: sum(c in e['c'] for e in out) for c in CASAS}, '; sin Casa:', sum(not e['c'] for e in out))

main()
