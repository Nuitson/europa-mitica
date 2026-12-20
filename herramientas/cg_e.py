"""«Cities and Guilds», grupo e (pp. 91-133: capítulos VI «Fairs & Markets» y VII «Trade»), para la página «Ciudades y Gremios» (js/app/saga/cities-guilds.js): data/cg-e.json.

  python -X utf8 herramientas/cg_e.py

Lee libros/en/cg.pdf con cg_comun.py (páginas 91 a 133 del PDF, que son las impresas). El texto es el del libro, en inglés y literal.
Texto de «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cg_comun import RAIZ, escribe, resumen

SALIDA = os.path.join(RAIZ, 'data', 'cg-e.json')
PESTANAS = [
    ('e-mercados', 'Mercados y mercancías', 'Markets'),
    ('e-magia', 'Comercio infernal y feérico (magia no hermética, aparte)', 'Infernal Trading'),
    ('e-ferias', 'Ferias: leyes, finanzas y ciclos', '=Fairs'),
    ('e-virtudes', 'Virtudes y defectos para mercaderes', 'Virtues and Flaws'),
    ('e-urbano', 'El mercader urbano', 'The Urban Merchant'),
    ('e-carretero', 'El carretero local', 'The Local Carrier'),
    ('e-aventurero', 'El aventurero mercader', 'The Merchant Adventurer'),
    ('e-factor', 'El factor', 'The Factor'),
    ('e-intriga', 'Intriga y acción indirecta', 'Skullduggery'),
    ('e-capo', 'El capo y la Orden de Hermes', 'The Capo'),
]

if __name__ == '__main__':
    D = escribe(SALIDA, 91, 133, PESTANAS)
    resumen(D)
