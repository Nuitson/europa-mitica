"""Lo que el capítulo III de «Casas de Hermes: Cultos Mistéricos» (La Casa Criamon) añade al catálogo de hechizos:
los 5 hechizos nuevos de los apéndices (pp. 131-133: Wallāda y la Prima Muscaria) en data/hechizos.json, con el texto del libro
(si ya están, no se repiten). Las guías de Artes de esas páginas, si las hay, están en js/app/guiassocietates.js.

  python -X utf8 herramientas/criamon_catalogo.py [ruta de hechizos.json]

Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). Las erratas del libro se copian tal cual."""
import json, os, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HECH = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'data', 'hechizos.json')

def h(id, n, tec, forma, nivel, pag, alc, dur, obj, desc, base, rit=False):
    x = {'id': 'mc-' + id, 'n': n, 'tec': tec, 'forma': forma, 'nivel': nivel, 'pag': pag, 'ab': 'HoH:MC', 'alc': alc, 'dur': dur, 'obj': obj}
    if rit: x['rit'] = True
    x['desc'] = desc
    x['base'] = base
    return x

HECHIZOS = [
    h('el-dulce-refugio-del-alma', 'El Dulce Refugio del Alma', 'Creo', 'Corpus', 35, 131, 'Toque', 'Anillo', 'Círculo',
      'Cura una Herida Media de todas las personas que estén dentro de un círculo trazado por el magus en el momento de lanzar este hechizo.', '(Base 20, +1 Toque, +2 Anillo)', True),
    h('alcanzar-el-punto-de-saturacion', 'Alcanzar el Punto de Saturación', 'Creo', 'Auram', 5, 132, 'Toque', 'Solar', 'Individuo',
      'Alrededor de Muscaria se extiende una bruma cargada de humedad que se propaga hasta ocupar una cámara grande en cuestión de segundos. Sin aire ni calor, la bruma no desaparecerá hasta la expiración del hechizo y todo a su contacto se humedecerá y cubrirá de rocío.', '(Base 1, +1 Toque, +2 Solar, +1 tamaño).'),
    h('abonar-la-tierra', 'Abonar la Tierra', 'Creo', 'Herbam', 35, 132, 'Toque', 'Anual', 'Límite',
      'Abona un suelo suelto y oxigenado de un gran campo de cultivo con una mezcla de serrín, micelios y distintas harinas vegetales para crear un sustrato óptimo para el crecimiento de las setas que cultiva Muscaria.', '(Base 2, +1 Toque, +4 Anual, +4 Límite).', True),
    h('nube-de-esporas', 'Nube de Esporas', 'Rego', 'Herbam', 35, 132, 'Toque', 'Momentáneo', 'Grupo',
      'Al tocar una plantación de setas, estas desprenden miles de esporas que el hechizo dirige hasta el sustrato designado por la lanzadora. Para que puedan germinar, tendrán que ser depositadas en suelo fértil y cumplir con los aspectos necesarios para su crecimiento (es decir, acidez del suelo, humedad y temperatura del aire).', '(Base 15, +1 Toque, +2 Grupo)'),
    h('las-ensenanzas-de-las-setas', 'Las Enseñanzas de las Setas', 'Creo', 'Mentem', 10, 133, 'Toque', 'Diámetro', 'Individuo',
      'El objetivo del hechizo tiene visiones alucinógenas placenteras que le ayudan a olvidar sus problemas. Tras la duración del hechizo, el objetivo se queda relajado y tiene una bonificación de +3 a su siguiente tirada de Concentración para ejecutar la siguiente tarea que vaya a realizar en los siguiente quince minutos. Tras ese tiempo, la concentración se disipa y el objetivo tiene una sensación de mareo que le dura un número de horas igual a 5 – Vitalidad.', '(Base 4, +1 Toque, +1 Diámetro)'),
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
