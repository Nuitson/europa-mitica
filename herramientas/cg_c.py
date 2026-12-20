"""«Cities and Guilds», grupo c (pp. 61-79: capítulo IV «Crafts»), para la página «Ciudades y Gremios» (js/app/saga/cities-guilds.js): data/cg-c.json.

  python -X utf8 herramientas/cg_c.py

Lee libros/en/cg.pdf con cg_comun.py (páginas 61 a 79 del PDF, que son las impresas). El texto es el del libro, en inglés y literal.
Texto de «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cg_comun import RAIZ, escribe, resumen

SALIDA = os.path.join(RAIZ, 'data', 'cg-c.json')
PESTANAS = [
    ('c-artesanos', 'Artesanos, talleres y encargos', 'Craftsmen'),
    ('c-produccion', 'Producción artesana y calidad', 'Basic Craftsman Production'),
    ('c-danados', 'Mercancía dañada y cerraduras', 'Damaged Goods'),
]

if __name__ == '__main__':
    D = escribe(SALIDA, 61, 79, PESTANAS)
    resumen(D)
