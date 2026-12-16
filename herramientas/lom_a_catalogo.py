# -*- coding: utf-8 -*-
"""«Lords of Men», grupo A (cap. III «Una comparación de títulos», p. 31 «A Consideration of Virtues and Flaws», y cap. II, recuadro «Paid Rights»,
p. 27): pone al día el compendio de Virtudes y Defectos (data/ayudas.json, doc «virtudes-defectos») con el texto del libro, en inglés y literal:
 - rellena la «Descripción» de «Gran Noble» (Great Noble; corrige su libro, que decía «Legends of Hermes» con página LoM 31) y de «Obligaciones
   caballerescas» (Knightly Demands), que estaban sin ella;
 - añade las que faltaban: «Derechos pagados» (Paid Rights, Virtud gratuita), y las versiones de este libro de «Noble Hacendado» (Landed Noble),
   «Caballero» (Knight) y «Juramento de lealtad» (Oath of Fealty).
Los textos se leen de data/lom-a.json (el que hace herramientas/lom_a.py: ejecútalo antes), pestañas «a-virtudes» y «a-mujeres». Se puede ejecutar
más de una vez: no repite filas ni pisa una descripción ya rellena. Con un argumento se trabaja sobre otro ayudas.json (para probar).

  python -X utf8 herramientas/lom_a_catalogo.py [ruta/a/ayudas.json]

Texto de «Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, sys
sys.stdout.reconfigure(encoding='utf-8')

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUTA = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'data', 'ayudas.json')
LIBRO = 'Lords of Men'
PAG = 'LoM 31'


def textos():
    D = json.load(open(os.path.join(RAIZ, 'data', 'lom-a.json'), encoding='utf8'))
    S = {s['id']: s['bloques'] for s in D['sec']}
    V = S['a-virtudes']

    def tras(titulo, hasta):
        """los párrafos que siguen al subtítulo «titulo» hasta el siguiente subtítulo (o hasta «hasta»)"""
        i = next(k for k, b in enumerate(V) if b.get('c') == titulo) + 1
        out = []
        while i < len(V) and 'c' not in V[i]:
            out.append(V[i]['p'])
            i += 1
        return out
    caja = next(b for b in S['a-mujeres'] if b.get('caja') == 'Paid Rights: A Free Virtue')
    return {'juramento': ' '.join(tras('Oath of Fealty (Major Story Flaw)', None)), 'demandas': ' '.join(tras('Knightly Demands (Major Story Flaw)', None)),
            'caballero': ' '.join(tras('Knight (Minor Virtue)', None)), 'hacendado': ' '.join(tras('Landed Noble (Major Virtue)', None)),
            'gran': ' '.join(tras('Great Noble (Two Major Virtues)', None)), 'derechos': ' '.join(caja['p'])}


def main():
    T = textos()
    d = json.loads(open(RUTA, encoding='utf8', newline='').read())
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    B = {b['id']: b for sh in vd['sheets'] for b in sh['blocks'] if 'rows' in b}
    V, D = B['virtudes']['rows'], B['defectos']['rows']
    rellenadas = nuevas_v = nuevas_d = 0
    # 1) las dos que ya estaban sin descripción
    for r in V:
        if r[0] == 'Gran Noble' and r[5] == PAG:
            if r[4] != LIBRO:
                r[4] = LIBRO
            if not r[7]:
                r[7] = T['gran']; rellenadas += 1
    for r in D:
        if r[0] == 'Obligaciones caballerescas' and r[5] == PAG and not r[7]:
            r[7] = T['demandas']; rellenadas += 1
    # 2) las que faltaban: (nombre, original, tipo, valor, página, resumen, texto)
    VIRT = [('Derechos pagados', 'Paid Rights', 'General', 'Gratuita', 'LoM 27',
             'Virtud gratuita de una mujer que ha pagado por adelantado una multa para hacer algo que se prohíbe a las mujeres (llevar un feudo propio, no casarse como se le indica, no estar en tutela…); puede tomar un Defecto de historia por el disgusto de su familia o de sus pretendientes. No sirve para lo que solo pueden hacer los hombres en la Iglesia, y ser caballero es difícil.', 'derechos'),
            ('Noble Hacendado', 'Landed Noble', 'Estatus Social', 'Mayor', PAG,
             'Versión de Lords of Men: el señor de un manor es el noble con tierras de menor rango. Pobre: sin excedente y una estación libre al año; normal: un segundo manor que debe servicio de caballero, diez villanos, dos estaciones libres y diez libras; rico: cinco manors, cuatro caballeros, cinco sargentos, cincuenta villanos, tres estaciones libres y veinte libras al año.', 'hacendado'),
            ('Caballero', 'Knight', 'Estatus Social', 'Menor', PAG,
             'Versión de Lords of Men: pocas mujeres sirven como caballeros en la Europa Mítica; se tratan al final del capítulo II (pp. 27-29).', 'caballero')]
    DEFE = [('Juramento de lealtad', 'Oath of Fealty', 'Historia', 'Mayor', PAG,
             'Versión de Lords of Men: no hace falta para las tierras alodiales, y un juramento sin consecuencias en el juego no es un Defecto (no se compensa con Virtudes). Se puede sustituir por Obligaciones caballerescas.', 'juramento')]
    for nom, orig, tipo, valor, pag, res, k in VIRT:
        if any(r[0] == nom and r[4] == LIBRO for r in V):
            continue
        V.append([nom, orig, tipo, valor, LIBRO, pag, res, T[k], '']); nuevas_v += 1
    for nom, orig, tipo, valor, pag, res, k in DEFE:
        if any(r[0] == nom and r[4] == LIBRO for r in D):
            continue
        D.append([nom, orig, tipo, valor, LIBRO, pag, res, T[k]]); nuevas_d += 1
    for sh in vd['sheets']:
        for b in sh['blocks']:
            if b.get('t') == 'stats':
                for it in b['items']:
                    if it['l'] == 'Virtudes' and sh['id'] == 'virtudes':
                        it['v'] = str(int(it['v']) + nuevas_v)
                    if it['l'] == 'Defectos' and sh['id'] == 'defectos':
                        it['v'] = str(int(it['v']) + nuevas_d)
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(RUTA, 'w', encoding='utf8', newline='').write(out)
    print('descripciones rellenadas', rellenadas, '· virtudes nuevas', nuevas_v, '· defectos nuevos', nuevas_d)


if __name__ == '__main__':
    main()
