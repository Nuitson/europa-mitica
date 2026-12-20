"""«Cities and Guilds», grupo d (pp. 80-90: capítulo V «Travel»), para la página «Ciudades y Gremios» (js/app/saga/cities-guilds.js): data/cg-d.json.

  python -X utf8 herramientas/cg_d.py

Lee libros/en/cg.pdf con cg_comun.py (páginas 80 a 90 del PDF, que son las impresas). El texto es el del libro, en inglés y literal.
Texto de «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cg_comun import RAIZ, escribe, resumen

SALIDA = os.path.join(RAIZ, 'data', 'cg-d.json')
PESTANAS = [
    ('d-transporte', 'Medios de transporte', 'Means of Transport'),
    ('d-navegacion', 'Vasos, ríos y tierra', 'Vessels'),
    ('d-maritimo', 'Combate naval y comercio marítimo', 'Ship Combat'),
]

if __name__ == '__main__':
    D = escribe(SALIDA, 80, 90, PESTANAS)
    resumen(D)
