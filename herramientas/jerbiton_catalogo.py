"""Lo que el capítulo II de «Casas de Hermes: Societates» (La Casa Jerbiton) añade al catálogo de hechizos:
los 16 hechizos de ejemplo de «Percepción y engaño» y «Memoria» (pp. 86-99) en data/hechizos.json, con el texto del libro (si ya están, no se repiten).
El texto sale de herramientas/jerbiton_societates.py, que lee el PDF; los hechizos salen también en su sitio dentro de la página «La Casa Jerbiton».

  python -X utf8 herramientas/jerbiton_catalogo.py [ruta de otro hechizos.json]

Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jerbiton_societates as J

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')

def slug(n):
    n = unicodedata.normalize('NFD', n.lower())
    n = ''.join(c for c in n if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', n).strip('-')

def hechizo(nombre):
    h = J.hechizo(nombre)
    x = {'id': 'sj-' + slug(nombre), 'n': nombre, 'tec': h['tec'], 'forma': h['forma'], 'nivel': h['nivel'], 'pag': h['pag'], 'ab': 'HoH:S',
         'alc': h['alc'], 'dur': re.sub(r' \(.*\)$', '', h['dur']), 'obj': h['obj']}
    if h['req']: x['req'] = h['req']
    x['desc'] = '\n'.join(h['desc'])
    x['base'] = h['base']
    return x

def main():
    ruta = sys.argv[1] if len(sys.argv) > 1 else HECH
    d = json.load(open(ruta, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    nuevos = [x for x in (hechizo(n) for n, _ in J.HECHIZOS) if x['id'] not in ids]
    d['h'] += nuevos
    open(ruta, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(nuevos), 'total', len(d['h']), '->', ruta)

if __name__ == '__main__':
    main()
