"""«Cities and Guilds», grupo A «Introducción y Ciudades» (la introducción, pp. 5-6, y el capítulo I «Towns & Cities», pp. 7-36) para la página
«Ciudades y Gremios» (js/app/saga/cities-guilds.js): data/cg-a.json.

  python -X utf8 herramientas/cg_a.py

Lee libros/en/cg.pdf con cg_comun.py (PyMuPDF: bloques de texto con su fuente y su posición). El texto es el del libro, en inglés y literal.
Cada pestaña empieza en un título de sección del libro (Lombardic 28 pt). Texto de «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc.
d/b/a Atlas Games)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cg_comun import RAIZ, escribe, resumen

SALIDA = os.path.join(RAIZ, 'data', 'cg-a.json')
PESTANAS = [
    ('a-intro', 'Introducción', 'Welcome to Town'),
    ('a-origen', 'Origen y cartas de villa', 'Urban vs. Rural'),
    ('a-comuna', 'La comuna: estructura y espacios', 'Structure'),
    ('a-poblacion', 'Población, familia y dieta', 'Populace'),
    ('a-enfermedad', 'Enfermedades', 'Disease'),
    ('a-crimen', 'Crimen y justicia', 'Crime'),
    ('a-ciudades', 'Ciudades de ejemplo', 'Shows of'),
]

if __name__ == '__main__':
    D = escribe(SALIDA, 5, 36, PESTANAS)
    resumen(D)
