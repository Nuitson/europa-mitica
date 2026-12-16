"""Lo que el capítulo I de «Reinos de Poder: La Magia» (El Reino del Poder Mágico, Lugares mágicos) añade al catálogo de hechizos:
los 13 hechizos de «Nuevos hechizos y guías» (pp. 16 y 33-35) en data/hechizos.json, con el texto del libro (si ya están, no se repiten).
Los lee de herramientas/rm_a.py (que a su vez lee el PDF).

  python -X utf8 herramientas/rm_a_catalogo.py

Texto de «Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys, unicodedata

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')


MINIMO = {'Alimentar las raíces de la Alianza': 25, 'Estratificar las realidades etéreas': 30}


def slug(t):
    t = unicodedata.normalize('NFD', t.lower())
    return re.sub(r'[^a-z0-9]+', '-', ''.join(c for c in t if unicodedata.category(c) != 'Mn')).strip('-')


def main():
    import rm_a
    nuevos = []
    for x in rm_a.HECHIZOS:
        niv = int(x['nivel']) if str(x['nivel']).isdigit() else None
        if niv is None:   # «General»: el nivel mínimo posible que da el libro en la descripción
            niv = MINIMO[x['n']]
        assert niv, x['n']
        e = {'id': 'rm-a-' + slug(x['n']), 'n': x['n'], 'tec': x['tec'], 'forma': x['forma'], 'nivel': niv, 'pag': x['pag'], 'ab': 'RoP:M', 'alc': x['alc'], 'dur': x['dur'], 'obj': x['obj']}
        if x['rit']: e['rit'] = True
        if x['req']: e['req'] = x['req']
        e['desc'] = '\n'.join(x['desc'])
        e['base'] = x['base']
        nuevos.append(e)
    D = json.load(open(HECH, encoding='utf8'))
    ids = {h['id'] for h in D['h']}
    add = [e for e in nuevos if e['id'] not in ids]
    D['h'] += add
    with open(HECH, 'w', encoding='utf8', newline='') as f:
        f.write(json.dumps(D, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(len(add), 'hechizos añadidos de', len(nuevos))


if __name__ == '__main__':
    main()
