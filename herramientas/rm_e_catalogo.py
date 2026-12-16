"""Lo que el final de «El Reino del Poder Mágico» (cap. VIII, elementales) añade al catálogo de hechizos: los 2 hechizos del recuadro
«Nuevos Hechizos Elementales y Guías para Hechizos» (p. 164) en data/hechizos.json, con el texto del libro (si ya están, no se repiten).
Los ejemplos de vis extraordinaria y el recipiente de vis efímera son efectos de la vis y de un objeto, no hechizos de catálogo; las guías
de Creo, Muto, Perdo y Rego (forma elemental) están en el texto de la página (#reino-magico--e-elem).

  python -X utf8 herramientas/rm_e_catalogo.py

Texto de «Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = os.path.join(RAIZ, 'data', 'hechizos.json')

def h(id, n, tec, forma, nivel, pag, alc, dur, obj, desc, base, rit=False):
    x = {'id': 'rm-e-' + id, 'n': n, 'tec': tec, 'forma': forma, 'nivel': nivel, 'pag': pag, 'ab': 'RoP:M', 'alc': alc, 'dur': dur, 'obj': obj}
    if rit: x['rit'] = True
    x['desc'] = '\n'.join(desc) if isinstance(desc, (list, tuple)) else desc
    x['base'] = base
    return x

HECHIZOS = [
    h('rarefacer-el-agua-cruda', 'Rarefacer el agua cruda', 'Creo', 'Aquam', 30, 164, 'Toque', 'Momentáneo', 'Individuo',
      'Este hechizo ritual rareface una cantidad base de agua (hasta un manantial de 5 metros de diámetro y 2 metros de profundidad) para crear un elemental de agua. En su tamaño máximo, el elemental tiene Poder 15 y Tamaño 0, aunque los cuerpos de agua más pequeños generarán elementales también de menor tamaño. La guía para personajes que aparece más adelante describe los elementales tipo que puede crear este hechizo. Para elementales más grandes (y por tanto más poderosos), este hechizo tiene que inventarse con un modificador al Tamaño para el Objetivo (cada uno de estos modificadores otorga un +3 al Tamaño). Puesto que el Tamaño determina el Poder (ver más adelante), una magnitud de Tamaño adicional otorga Poder 20 (Tamaño +3) a un elemental, dos magnitudes Poder 25 (Tamaño +6), etc. Este hechizo no tiene que Penetrar el Poder del elemental, ya que hasta la finalización del hechizo el elemental no existe.',
      '(Base 25, +1 Toque)', True),
    h('doblegar-al-fuego-vivo', 'Doblegar al fuego vivo', 'Rego', 'Ignem', 20, 164, 'Voz', 'Concentración', 'Individuo',
      'Este hechizo le permite al lanzador controlar las acciones de un elemental de fuego de hasta Tamaño 0, si el Total de Penetración supera el Poder Mágico del elemental. Para elementales más grandes hay que utilizar versiones del hechizo con modificadores al Tamaño para el Objetivo. Si un elemental ya está bajo algún tipo de control sobrenatural, el último hechizo o poder utilizado es el que lo gobierna.',
      '(Base 5, +2 Voz, +1 Concentración)'),
]

def main():
    d = json.load(open(HECH, encoding='utf8'))
    ids = {x['id'] for x in d['h']}
    nuevos = [x for x in HECHIZOS if x['id'] not in ids]
    d['h'] += nuevos
    open(HECH, 'w', encoding='utf8', newline='').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('hechizos añadidos:', len(nuevos), 'total', len(d['h']))

if __name__ == '__main__':
    main()
