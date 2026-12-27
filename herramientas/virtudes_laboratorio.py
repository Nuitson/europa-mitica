"""Monta en data/ayudas.json la página de Ayudas de juego «Virtudes y Defectos de laboratorio» (#virtudes-defectos-laboratorio) con lo que hay en
data/laboratorio.json («Alianzas», cap. IX, desde la pág. 147): las Virtudes y Defectos con lo que cambian y su texto literal, y los Distintivos.

Es idempotente: si cambia data/laboratorio.json, se ejecuta otra vez y la página queda al día.

  python -X utf8 herramientas/virtudes_laboratorio.py
"""
import json, os

DATOS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
AYUDAS = os.path.join(DATOS, 'ayudas.json')
ID = 'virtudes-defectos-laboratorio'
DE = {'Arte': ' de Arte', 'Forma': ' de Forma', 'Actividad': ' de actividad', 'Distintivo': ' del Distintivo'}


def sgn(v):
    return ('+' if v > 0 else '−' if v < 0 else '') + str(abs(v))


def efecto(d):
    """lo mismo que efectoTxt (js/app/saga/laboratory.js)"""
    a = ', '.join(sgn(v) + ' ' + k for k, v in d['mods'].items())
    b = ', '.join(str(g['v']) + (' punto' if g['v'] == 1 else ' puntos') + ' de Especialización' + (' (' + ', '.join(g['de']) + ')' if g.get('de') else DE.get(g['libre'], ''))
                  if g.get('libre') else sgn(g['v']) + ' ' + ' o '.join(g['de']) for g in d['esp'])
    return '; '.join(x for x in [a, b] + d['var'] if x)


def main():
    lab = json.load(open(os.path.join(DATOS, 'laboratorio.json'), encoding='utf8'))
    vd = [[d['n'], d['clase'], d['valor'], d['cat'], efecto(d), d['txt']] for d in lab['vd']]
    dist = [[d['n'], ' · '.join(d['de']), d['txt']] for d in lab['distintivos']]
    doc = {'id': ID, 'title': 'Virtudes y Defectos de laboratorio', 'kind': 'tabla',
           'blurb': 'Las Virtudes y Defectos que puede tener un laboratorio, con lo que cambia cada uno y el texto de «Alianzas», y la lista de Distintivos.',
           'sheets': [
               {'id': 'lista', 'title': 'Virtudes y Defectos', 'blocks': [
                   {'t': 'table', 'id': 'vd-laboratorio', 'cols': ['Nombre', 'Clase', 'Valor', 'Tipo', 'Efecto', 'Descripción'], 'rows': vd, 'search': True, 'filters': [1, 2, 3], 'sort': 0, 'long': [5]}]},
               {'id': 'distintivos', 'title': 'Distintivos', 'blocks': [
                   {'t': 'table', 'id': 'distintivos-laboratorio', 'cols': ['Distintivo', 'Especializaciones', 'Descripción'], 'rows': dist, 'search': True, 'filters': [1], 'multi': [1], 'sort': 0, 'long': [2]}]}]}
    d = json.load(open(AYUDAS, encoding='utf8'))
    i = next((i for i, x in enumerate(d['docs']) if x['id'] == ID), None)
    if i is None:
        d['docs'].append(doc)
        hijos = next(n for n in d['tree'] if n['f'] == 'Ayudas de juego')['children']
        hijos.insert(next(i for i, c in enumerate(hijos) if c.get('d') == 'virtudes-defectos') + 1, {'d': ID})
    else:
        d['docs'][i] = doc
    # (the laboratory's guide leads here)
    guia = next((x for x in d['docs'] if x['id'] == 'guia-laboratorio'), None)
    if guia:
        bl = guia['sheets'][0]['blocks']
        bl[:] = [b for b in bl if b['t'] != 'links']
        bl.insert(0, {'t': 'links', 'cap': 'Listas', 'items': [['Virtudes y Defectos de laboratorio', ID], ['Distintivos', ID + '--distintivos']]})
    with open(AYUDAS, 'w', encoding='utf8', newline='') as f:
        f.write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
    print(len(vd), 'Virtudes y Defectos,', len(dist), 'Distintivos')


if __name__ == '__main__':
    main()
