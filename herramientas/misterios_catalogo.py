"""Lo que el capítulo I de «Casas de Hermes: Cultos Mistéricos» (Los Misterios) añade al catálogo de hechizos: los hechizos con Artes
concretas (La Transformación del Jerarca en Ascenso, los tres hechizos oníricos, los de synthemata y Nombres de Poder e Invocar el Pacto
de (Demon)) en data/hechizos.json, con el texto del libro (si ya están, no se repiten). Los hechizos «plantilla» con Técnica y Forma
a elegir (La Forma en Ascenso del Jerarca, Invocar al Espíritu de (Hechizo) y de (Te-Fo)) y el efecto Encantar el Objeto Adivinatorio
se quedan en la página «Los Misterios» (data/misterios.json).

  python -X utf8 herramientas/misterios_catalogo.py [ruta/a/hechizos.json]

Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, re, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'data', 'hechizos.json')
MIS = os.path.join(RAIZ, 'data', 'misterios.json')

# (título en la página, id, nombre, Técnica, Forma, nivel, página impresa, requisito, ritual)
LISTA = [('La Transformación del Jerarca en Ascenso', 'la-transformacion-del-jerarca-en-ascenso', 'La Transformación del Jerarca en Ascenso', 'Creo', 'Vim', 'Gen', 11, None, True),
         ('El Soñador Lúcido', 'el-sonador-lucido', 'El Soñador Lúcido', 'Muto', 'Mentem', 20, 15, 'Intellego', False),
         ('La Senda Hacia Lemnos', 'la-senda-hacia-lemnos', 'La Senda Hacia Lemnos', 'Muto', 'Mentem', 30, 15, 'Intellego', False),
         ('La Calzada Hacia Lemnos', 'la-calzada-hacia-lemnos', 'La Calzada Hacia Lemnos', 'Muto', 'Mentem', 40, 15, 'Intellego', False),
         ('La Synthemata del Señor de los Efugios (Nombre del Espíritu)', 'la-synthemata-del-senor-de-los-efugios', 'La Synthemata del Señor de los Efugios (Nombre del Espíritu)', 'Muto', 'Vim', 'Gen', 21, None, False),
         ('Nombre de Poder (X)', 'nombre-de-poder-x', 'Nombre de Poder (X)', 'Muto', 'Vim', 'Gen', 22, None, False),
         ('La Synthemata de (Nombre del Demon)', 'la-synthemata-de-nombre-del-demon', 'La Synthemata de (Nombre del Demon)', 'Muto', 'Vim', 'Gen', 24, None, False),
         ('La Synthemata Pertinaz de (Nombre del Demon)', 'la-synthemata-pertinaz-de-nombre-del-demon', 'La Synthemata Pertinaz de (Nombre del Demon)', 'Muto', 'Vim', 'Gen', 24, None, False),
         ('Invocar el Pacto de (Demon)', 'invocar-el-pacto-de-demon', 'Invocar el Pacto de (Demon)', 'Rego', 'Vim', 'Gen', 27, None, True)]

def bloques():
    D = json.load(open(MIS, encoding='utf8'))
    return [b for s in D['sec'] for b in s['bloques']]

def hechizo(B, t, id, n, tec, forma, nivel, pag, req, rit):
    k = next(i for i, b in enumerate(B) if b.get('c') == t)
    est = B[k + 1]['f']
    m = re.search(r'A: ([^,]+(?: \([^)]*\))?), D: ([^,]+(?: \([^)]*\))?), O: ([^,]+(?: \([^)]*\))?)', est)
    alc, dur, obj = m.groups()
    ps = []
    for b in B[k + 2:]:
        if 'l' in b: ps += b['l']; continue
        if 'p' not in b or isinstance(b['p'], list): break
        ps.append(b['p'])
    if t.startswith('La Synthemata Pertinaz'): ps[0] = ps[0].lstrip(', ').replace('Mistérico ', '', 1) if ps[0].startswith(', Mistérico') else ps[0]
    base = None
    if re.fullmatch(r'\((Base|Guía única)[^)]*\)\.?', ps[-1]): base = ps.pop().rstrip('.')
    else:
        mb = re.search(r' ?(\((?:Base|Guía única)[^)]*\))\.?$', ps[-1])
        if mb: base = mb.group(1); ps[-1] = ps[-1][:mb.start()].rstrip()
    x = {'id': 'mm-' + id, 'n': n, 'tec': tec, 'forma': forma, 'nivel': nivel, 'pag': pag, 'ab': 'HoH:MC', 'alc': alc, 'dur': dur, 'obj': obj}
    if rit: x['rit'] = True
    if req: x['req'] = req
    x['desc'] = '\n'.join(ps)
    if base: x['base'] = base
    return x

def main():
    B = bloques()
    H = json.load(open(HECH, encoding='utf8'))
    ya = {h['id'] for h in H['h']}
    nuevos = [hechizo(B, *z) for z in LISTA]
    añadidos = [x for x in nuevos if x['id'] not in ya]
    H['h'] += añadidos
    with open(HECH, 'w', encoding='utf8', newline='\n') as f:
        json.dump(H, f, ensure_ascii=False, separators=(',', ':')); f.write('\n')
    print('hechizos añadidos:', len(añadidos), '| total:', len(H['h']))
    for x in añadidos: print(' ', x['id'], x['nivel'], x['alc'], '/', x['dur'], '/', x['obj'], '|', x.get('base'), '|', x['desc'][:60])

if __name__ == '__main__':
    main()
