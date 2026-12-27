# -*- coding: utf-8 -*-
"""Qué módulos precarga la web, calculado de los import de js/.

  python herramientas/precarga.py             imprime las dos listas y avisa de lo que falte
  python herramientas/precarga.py --escribir  además actualiza index.html y js/app/carga.js

El arranque (index.html) es el cierre estático de js/app/main.js; lo de la saga (js/app/carga.js), el de js/app/saga/todo.js
menos lo anterior. Ejecutarlo al añadir o quitar un módulo o un import."""
import os
import posixpath
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ESTATICO = re.compile(r"""^\s*(?:import|export)\b(?:[^;'"()]*?\bfrom)?\s*['"](\.[^'"]+)['"]""", re.M)
DINAMICO = re.compile(r"""\bimport\(\s*['"](\.[^'"]+)['"]\s*\)""")


def lee(ruta):
    with open(os.path.join(RAIZ, ruta), 'rb') as f:
        return f.read().decode('utf-8')


def codigo(ruta):
    return re.sub(r'/\*.*?\*/', '', lee(ruta), flags=re.S)


def deps(ruta, patron):
    return [posixpath.normpath(posixpath.join(posixpath.dirname(ruta), p)) for p in patron.findall(codigo(ruta))]


def cierre(entradas, patrones=(ESTATICO,)):
    vistos, cola = [], list(entradas)
    while cola:
        ruta = cola.pop(0)
        if ruta in vistos:
            continue
        if not os.path.isfile(os.path.join(RAIZ, ruta)):
            sys.exit('No existe: ' + ruta)
        vistos.append(ruta)
        for patron in patrones:
            cola += deps(ruta, patron)
    return vistos


def pon(ruta, ini, fin, lineas):
    texto = lee(ruta)
    nl = '\r\n' if '\r\n' in texto else '\n'
    a, b = texto.index(ini) + len(ini), texto.index(fin)
    nuevo = texto[:a] + nl + ''.join(x + nl for x in lineas) + texto[b:]
    if nuevo != texto:
        with open(os.path.join(RAIZ, ruta), 'wb') as f:
            f.write(nuevo.encode('utf-8'))
        print('actualizado ' + ruta)


def main():
    arranque = cierre(['js/app/main.js'])
    saga = [r for r in cierre(['js/app/saga/todo.js']) if r not in arranque]
    print('ARRANQUE (%d módulos, %d KB)' % (len(arranque), sum(os.path.getsize(os.path.join(RAIZ, r)) for r in arranque) // 1024))
    print('  ' + '\n  '.join(arranque))
    print('SAGA (%d módulos, %d KB)' % (len(saga), sum(os.path.getsize(os.path.join(RAIZ, r)) for r in saga) // 1024))
    print('  ' + '\n  '.join(saga))

    sw = lee('sw.js')
    bloque = sw[sw.index('const FILES = ['):]
    files = re.findall(r"'([^']+)'", re.sub(r'//[^\n]*', '', bloque[:bloque.index('\n];')]))
    todos = cierre(['js/app/main.js', 'js/app/saga/todo.js'], (ESTATICO, DINAMICO))
    for r in todos:
        if r not in files:
            print('AVISO: falta en FILES de sw.js: ' + r)
    for r in files:
        if r != './' and not os.path.isfile(os.path.join(RAIZ, r)):
            print('AVISO: está en FILES de sw.js y no existe: ' + r)

    if '--escribir' in sys.argv:
        pon('index.html', '<!-- precarga:inicio -->', '<!-- precarga:fin -->',
            ['<link rel="modulepreload" href="%s">' % r for r in arranque])
        rel = [posixpath.relpath(r, 'js/app') for r in saga]
        pon('js/app/carga.js', '/* precarga:inicio */', '/* precarga:fin */', rel)


if __name__ == '__main__':
    main()
