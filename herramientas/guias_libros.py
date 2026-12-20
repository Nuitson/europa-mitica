"""Monta en data/ayudas.json las guías de Ayudas de juego que reciben lo que se sacó de las páginas de los libros (js/app/libroguia.js dice qué pestaña va a
cada hoja; aquí se ponen las hojas y sus bloques {t: 'libro', l, s}, que pintan el texto literal del libro y sus calculadoras):

 - «Alcances y duraciones» (antes «Alcances Merinita», id alcances-merinita -> alcances-duraciones): una pestaña por tradición: Merinita (lo que ya había),
   Infernal (RoP:I p. 103), Santa (RoP:D p. 68) y Señores de Hombres (los objetivos Grupo y Límite en batalla, LoM p. 109).
 - «Guías de maleficios»: la hoja Principal trae, como la de las guías herméticas, la tabla de Métodos × Poderes (cada casilla lleva a su guía) y el texto del
   libro sobre los maleficia (fórmula, Métodos y maleficia poderosos); cada Poder lleva detrás su texto del libro (ejemplos y tablas, con sus calculadoras), y
   el Ars Goetia (las cuatro artes goéticas) tiene sus hojas.
 - «Guías de milagros» (nueva): los milagros de la Fe verdadera, los de los santos y cómo invocar a un santo (RoP:D pp. 60-61 y 87-89).

Es idempotente: se puede ejecutar otra vez y deja lo mismo.

  python -X utf8 herramientas/guias_libros.py [ruta/a/ayudas.json]
"""
import json, os, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AYUDAS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'data', 'ayudas.json')

LIB = lambda l, s: {'t': 'libro', 'l': l, 's': s}
ES_LIBRO = lambda b: b.get('t') == 'libro' or b.get('libro_g')


def sin_libro(bl):
    """los bloques de una hoja sin lo que puso esta herramienta (para poder volver a ejecutarla)"""
    return [b for b in bl if not ES_LIBRO(b)]


def main():
    d = json.load(open(AYUDAS, encoding='utf8'))
    docs = d['docs']
    por_id = {x['id']: x for x in docs}

    # ---------------------------------------------------------------- Alcances y duraciones
    al = por_id.get('alcances-merinita') or por_id['alcances-duraciones']
    mer = next((s for s in al['sheets'] if s['id'] in ('hoja-1', 'merinita')), al['sheets'][0])
    mer.update({'id': 'merinita', 'title': 'Merinita'})
    mer['blocks'] = sin_libro(mer['blocks'])
    if mer['blocks'] and mer['blocks'][0].get('t') == 'p' and mer['blocks'][0]['x'].startswith('Alcances, objetivos y duraciones propios de la Casa Merinita'):
        pass
    al.update({'id': 'alcances-duraciones', 'title': 'Alcances y duraciones',
               'blurb': 'Alcances, duraciones y objetivos que no son los del libro básico, por tradición: Merinita, infernales, santos y los de la batalla.'})
    al['sheets'] = [mer,
                    {'id': 'infernal', 'title': 'Infernal', 'blocks': [
                        {'t': 'p', 'x': 'Los alcances, duraciones y objetivos que añaden los maleficia infernales. Las guías de cada Poder están en las Guías de maleficios.'},
                        {'t': 'links', 'cap': 'Ver también', 'items': [['Guías de maleficios', 'guias-maleficios']]}, LIB('ri', 'e-parametros')]},
                    {'id': 'santa', 'title': 'Santa', 'blocks': [
                        {'t': 'p', 'x': 'Los alcances, duraciones y objetivos de la magia santa (Realms of Power: The Divine).'}, LIB('rd', 'c-rangos')]},
                    {'id': 'senores-de-hombres', 'title': 'Señores de Hombres', 'blocks': [
                        {'t': 'p', 'x': 'Cómo funcionan en una batalla los objetivos herméticos Grupo y Límite (Lords of Men).'}, LIB('lom', 'd-magia')]}]

    # ---------------------------------------------------------------- Guías de maleficios
    ma = por_id['guias-maleficios']
    hojas = {s['id']: s for s in ma['sheets']}
    pri = hojas['principal']
    pri['blocks'] = [b for b in sin_libro(pri['blocks']) if b.get('t') not in ('matrix', 'disenador') and not (b.get('t') == 'h3' and b.get('x') in ('Métodos y Poderes', 'Del libro'))]
    poderes = ['Consumición', 'Diabolismo', 'Efusión', 'Maldición', 'Fantasma', 'Psicomanía']
    matriz = {'t': 'matrix', 'doc': 'guias-maleficios', 'colLbl': 'Poder', 'rows': ['Libertinaje', 'Encantamiento'], 'cols': poderes,
              'abbr': {'Libertinaje': 'Li', 'Encantamiento': 'En', 'Consumición': 'Con', 'Diabolismo': 'Dia', 'Efusión': 'Efu', 'Maldición': 'Mal',
                       'Fantasma': 'Fan', 'Psicomanía': 'Psi'}}
    pri['blocks'] = ([{'t': 'p', 'x': 'Guías de nivel para diseñar maleficia. Cada Poder tiene su hoja; dentro de ella, los dos Métodos con sus tablas de nivel. '
                                     'Pulsa una combinación para ir directamente a ella. Los alcances, duraciones y objetivos infernales están en «Alcances y duraciones».'},
                      {'t': 'disenador', 'trad': 'maleficio'}, {'t': 'h3', 'x': 'Métodos y Poderes'}, matriz,
                      {'t': 'links', 'cap': 'Alcances', 'items': [['Alcances y duraciones infernales', 'alcances-duraciones--infernal']]}]
                     + [b for b in pri['blocks'] if not (b.get('t') == 'p' and b['x'].startswith('Guías de nivel para diseñar maleficia'))
                        and not (b.get('t') == 'links' and b.get('cap') == 'Alcances')]
                     + [{'t': 'h3', 'x': 'Del libro'}, LIB('ri', 'e-maleficium'), LIB('ri', 'e-metodos'), LIB('ri', 'e-potentes')])
    for pid, sec in (('consumicion', 'e-consumicion'), ('diabolismo', 'e-diableria'), ('efusion', 'e-efusion'), ('maldicion', 'e-maldicion'),
                     ('fantasma', 'e-fantasma'), ('psicomania', 'e-psicomaquia')):
        s = hojas[pid]
        s['blocks'] = [b for b in sin_libro(s['blocks']) if not (b.get('t') == 'h3' and b.get('x') == 'Del libro: ejemplos y guías')] + \
            [{'t': 'h3', 'x': 'Del libro: ejemplos y guías'}, LIB('ri', sec)]
    goe = [('ars-goetia', 'Ars Goetia', 'e-goetia'), ('invocar', 'Invocar', 'e-invocar'), ('ablacion', 'Ablación', 'e-ablacion'),
           ('atadura', 'Atadura', 'e-atadura'), ('mando', 'Mando', 'e-mandar')]
    ma['sheets'] = [s for s in ma['sheets'] if s['id'] not in {g[0] for g in goe}] + \
        [{'id': i, 'title': t, 'blocks': [{'t': 'disenador', 'trad': 'maleficio', 'modo': 'goetia'}, LIB('ri', s)]} for i, t, s in goe]
    links = next((b for b in pri['blocks'] if b.get('t') == 'links' and b.get('cap') == 'Poderes'), None)
    if links is not None:
        links['items'] = [x for x in links['items'] if x[1] not in ['guias-maleficios--' + g[0] for g in goe]]
    pri['blocks'] = [b for b in pri['blocks'] if not (b.get('t') == 'links' and b.get('cap') == 'Ars Goetia')]
    i = pri['blocks'].index(links) + 1 if links is not None else len(pri['blocks'])
    pri['blocks'].insert(i, {'t': 'links', 'cap': 'Ars Goetia', 'items': [[t, 'guias-maleficios--' + g] for g, t, _ in goe]})
    ma['blurb'] = 'Maleficium infernal: métodos Libertinaje y Encantamiento, sus seis Poderes y el Ars Goetia, con el texto del libro y sus calculadoras.'

    # ---------------------------------------------------------------- Guías de milagros
    PODERES_S = [('abjuracion', 'Abjuración', 'b-abjuracion'), ('bendicion', 'Bendición', 'b-bendicion'), ('maldicion', 'Maldición', 'b-maldicion'),
                 ('intervencion', 'Intervención', 'b-intervencion'), ('trascendencia', 'Trascendencia', 'b-trascendencia'),
                 ('comprension', 'Comprensión', 'b-comprension'), ('maravillas', 'Maravillas', 'b-maravillas')]
    G = lambda x: 'guias-milagros--' + x
    mi = {'id': 'guias-milagros', 'title': 'Guías de milagros', 'kind': 'guia',
          'blurb': 'Milagros de la Fe verdadera y de los santos, Métodos y Poderes santos, Ceremonia y magia santa, con el texto del libro y sus calculadoras.',
          'sheets': [
              {'id': 'principal', 'title': 'Principal', 'blocks': [
                  {'t': 'p', 'x': 'Lo que pueden hacer los bendecidos por Dios: rezar por un milagro con la Fe verdadera, los Poderes santos (cada uno se activa con un Método), '
                                  'los milagros de los santos y cómo se invoca (o se amenaza) a un santo. Cada tipo tiene su hoja.'},
                  {'t': 'disenador', 'trad': 'milagro'},
                  {'t': 'links', 'cap': 'Con Invocación', 'items': [[t, G(i)] for i, t, _ in PODERES_S if t in ('Abjuración', 'Bendición', 'Maldición', 'Maravillas')]},
                  {'t': 'links', 'cap': 'Con Meditación', 'items': [[t, G(i)] for i, t, _ in PODERES_S if t in ('Bendición', 'Intervención', 'Trascendencia', 'Comprensión')]},
                  {'t': 'links', 'cap': 'Con Pureza', 'items': [[t, G(i)] for i, t, _ in PODERES_S if t in ('Abjuración', 'Maldición', 'Intervención', 'Trascendencia')]},
                  {'t': 'links', 'cap': 'Reglas', 'items': [['Efectos milagrosos y tragedias de soberbia', G('efectos')], ['Métodos y tradiciones', G('metodos')], ['Poderes y efectos', G('poderes')],
                                                          ['Ceremonia', G('ceremonia')], ['Magia santa', G('magia-santa')], ['Milagros de los santos', G('santos')], ['Invocar a un santo', G('invocar')]]},
                  {'t': 'links', 'cap': 'Alcances', 'items': [['Alcances y duraciones santos', 'alcances-duraciones--santa']]},
                  {'t': 'h3', 'x': 'Milagros de la Fe verdadera'}, LIB('rd', 'c-milagros')]},
              {'id': 'efectos', 'title': 'Efectos milagrosos', 'blocks': [LIB('rd', 'b-efectos')]},
              {'id': 'metodos', 'title': 'Métodos y tradiciones', 'blocks': [LIB('rd', 'b-metodos')]},
              {'id': 'poderes', 'title': 'Poderes y efectos', 'blocks': [LIB('rd', 'b-poderes')]}]
                    + [{'id': i, 'title': t, 'blocks': [{'t': 'disenador', 'trad': 'milagro', 'b': t}, LIB('rd', s)]} for i, t, s in PODERES_S]
                    + [{'id': 'ceremonia', 'title': 'Ceremonia', 'blocks': [LIB('rd', 'b-habilidades')]},
                       {'id': 'magia-santa', 'title': 'Magia santa', 'blocks': [LIB('rd', 'c-magia'), LIB('rd', 'c-beneficios')]},
                       {'id': 'santos', 'title': 'Milagros de los santos', 'blocks': [LIB('rd', 'd-milagros')]},
                       {'id': 'invocar', 'title': 'Invocar a un santo', 'blocks': [LIB('rd', 'd-invocar')]}]}
    if 'guias-milagros' in por_id:
        docs[docs.index(por_id['guias-milagros'])] = mi
    else:
        docs.insert(docs.index(ma) + 1, mi)

    # ---------------------------------------------------------------- el índice de Ayudas de juego
    # hechicería feérica: el diseñador de ritos en cada hoja (las hojas de Técnica no traen «sec», así que no tienen la barra de las guías de hechizos)
    fe = next((x for x in d['docs'] if x['id'] == 'guias-hechiceria-feerica'), None)
    if fe:
        for sh in fe['sheets']:
            if sh['id'] == 'simpatia':
                continue
            sh['blocks'] = [b for b in sh['blocks'] if b.get('t') != 'disenador']
            sh['blocks'].insert(0, {'t': 'disenador', 'trad': 'rito', **({} if sh['id'] == 'principal' else {'b': sh['title']})})

    def arbol(n):
        if isinstance(n, dict):
            if n.get('d') == 'alcances-merinita':
                n['d'] = 'alcances-duraciones'
            ch = n.get('children')
            if isinstance(ch, list):
                ids = [c.get('d') for c in ch if isinstance(c, dict)]
                if 'guias-maleficios' in ids and 'guias-milagros' not in ids:
                    ch.insert(ids.index('guias-maleficios') + 1, {'d': 'guias-milagros'})
                for c in ch:
                    arbol(c)
        elif isinstance(n, list):
            for c in n:
                arbol(c)
    arbol(d['tree'])

    open(AYUDAS, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
    print('Alcances y duraciones:', [s['title'] for s in al['sheets']])
    print('Guías de maleficios:', [s['title'] for s in ma['sheets']])
    print('Guías de milagros:', [s['title'] for s in mi['sheets']])


if __name__ == '__main__':
    main()
