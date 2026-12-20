"""«Cities and Guilds», grupo f (pp. 134-145: capítulo VIII «The Goods of Europe» y el apéndice de precios), para la página «Ciudades y Gremios» (js/app/saga/cities-guilds.js): data/cg-f.json.

  python -X utf8 herramientas/cg_f.py

Lee libros/en/cg.pdf con cg_comun.py (páginas 134 a 145 del PDF, que son las impresas). El texto es el del libro, en inglés y literal.
Texto de «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cg_comun import RAIZ, escribe, resumen

SALIDA = os.path.join(RAIZ, 'data', 'cg-f.json')
PESTANAS = [
    ('f-bienes', 'Bienes de Europa', 'Bulk Goods'),
    ('f-precios', 'Precios de los bienes', 'Prices of Goods'),
    ('f-lista', 'Moneda medieval y lista de precios', 'Medieval Money'),
]

if __name__ == '__main__':
    D = escribe(SALIDA, 134, 145, PESTANAS)
    resumen(D)
