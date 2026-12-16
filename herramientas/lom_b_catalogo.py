"""«Lords of Men», cap. V (p. 61, recuadro «New Virtues»): pone al día el compendio de Virtudes y Defectos (data/ayudas.json, doc «virtudes-defectos»,
hoja «Virtudes»), con el texto del libro, en inglés y literal, en la columna «Descripción»:

 - Falconer y Marshal (Estatus Social, Menor) ya estaban en el compendio con «Lords of Men» (LoM 61) y su resumen, pero sin descripción:
   se les pone el texto del libro. Al Marshal se le corrige además el resumen, que hablaba del cargo de la guardia del rey y no de lo que dice
   el libro (el encargado de las cuadras superiores); solo si sigue con el resumen antiguo.
 - Master of Kennels (Estatus Social, Menor) estaba solo con la versión de «Grogs» (p. 76): se añade la de «Lords of Men» (LoM 61), que es otra
   Virtud con el mismo nombre (como ya pasa con otras del compendio), con sus etiquetas (50 px extra y Habilidades marciales gratis).

Es idempotente (si ya está puesto, no se repite). Los textos salen de herramientas/lom_b.py (el mismo que hace data/lom-b.json), es decir, del PDF.

  python -X utf8 herramientas/lom_b_catalogo.py

Texto de «Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import lom_b as B                       # noqa: E402  (al importarlo lee el PDF; no escribe nada)

RUTA = os.path.join(os.path.dirname(AQUI), 'data', 'ayudas.json')
LIBRO = 'Lords of Men'
PAG = 'LoM 61'

RESUMEN_MK = ('El personaje dirige las perreras de un noble: se ocupa del adiestramiento, la cría y la salud de los perros, organiza a los perreros '
              'y suele cabalgar con la cacería. Es plebeyo pero muy respetado en la casa; recibe 50 px extra para Trato con Animales, Etiqueta, Cazar, '
              'Latín, Profesión: Master of Kennels y Cabalgar, y puede tomar Habilidades marciales gratis.')
RESUMEN_MARSHAL_VIEJO = 'El personaje es mariscal: jefe de la guardia del rey y, en guerra, del ejército real en campaña, encargado de reclutarlo y abastecerlo. En cortes menores el cargo pesa menos.'
RESUMEN_MARSHAL = ('El personaje es el mariscal que coordina el cuidado, la alimentación y el bienestar de los animales de las cuadras superiores o mayores '
                   '(un título de mucho honor: hasta el mariscal de un barón es importante). Recibe 50 px extra para Trato con Animales, Etiqueta, Cazar, '
                   'Latín, Profesión: Marshal y Cabalgar, y puede tomar Habilidades marciales gratis; su Profesión: Marshal vale como Medicina para tratar a los animales.')


def texto(nombre):
    """el texto del libro de una Virtud: sus párrafos, separados por una línea en blanco (como las otras descripciones)"""
    return '\n\n'.join(B.VIRT[nombre])


def main():
    d = json.loads(open(RUTA, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    T = next(b for sh in vd['sheets'] for b in sh['blocks'] if b.get('id') == 'virtudes' and 'rows' in b)
    cols = T['cols']
    assert cols[:8] == ['Nombre', 'Original', 'Tipo', 'Valor', 'Libro', 'Pág.', 'Resumen', 'Descripción'], cols
    nuevas = puestas = 0
    for r in T['rows']:
        if r[4] == LIBRO and r[1] in ('Falconer', 'Marshal'):
            t = texto(r[1])
            if r[7] != t:
                r[7] = t; puestas += 1
            if r[1] == 'Marshal' and r[6] == RESUMEN_MARSHAL_VIEJO:
                r[6] = RESUMEN_MARSHAL
    if not any(r[1] == 'Master of Kennels' and r[4] == LIBRO for r in T['rows']):
        T['rows'].append(['Maestro de Perreras', 'Master of Kennels', 'Estatus Social', 'Menor', LIBRO, PAG, RESUMEN_MK, texto('Master of Kennels'),
                          'Reparto px · Desbloqueo reparto · Mejoras sociales'])
        nuevas += 1
    for sh in vd['sheets']:
        if sh['id'] != 'virtudes':
            continue
        for b in sh['blocks']:
            if b.get('t') == 'stats':
                for it in b['items']:
                    if it['l'] == 'Virtudes':
                        it['v'] = str(int(it['v']) + nuevas)
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(RUTA, 'w', encoding='utf8', newline='').write(out)
    print('descripciones puestas', puestas, '· virtudes nuevas', nuevas)


if __name__ == '__main__':
    main()
