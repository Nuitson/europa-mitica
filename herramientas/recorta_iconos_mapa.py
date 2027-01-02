"""Corta las láminas de iconos del mapa (Copilot, 4×3 sobre verde #00FF00) en viaje/iconos/<reino>-<tipo>.webp.
Uso: python herramientas/recorta_iconos_mapa.py lamina.png reino1 reino2 reino3
Columnas: ciudad, villa, castillo, marco. El verde se quita, también el de dentro de los marcos.
Sin láminas (python herramientas/recorta_iconos_mapa.py huecos) escribe los huecos de los marcos, para HUECO de viaje/index.html."""
import math
import sys
from pathlib import Path
import numpy as np
from PIL import Image

TIPOS = ('ciudad', 'villa', 'castillo', 'marco')
SALIDA = Path(__file__).resolve().parent.parent / 'viaje' / 'iconos'
LADO = 128


def corte(lleno, n):
    """Los n+1 cortes: la línea más vacía cerca de cada borde de casilla."""
    L = len(lleno); c = [0]
    for i in range(1, n):
        m = L * i // n; d = L // n // 4
        z = lleno[m - d:m + d]; v = np.flatnonzero(z == z.min())
        c.append(m - d + int(v[np.argmin(abs(v - d))]))
    return c + [L]


def main(lamina, reinos):
    a = np.asarray(Image.open(lamina).convert('RGB')).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    verde = g - np.maximum(r, b)                       # 255 en el fondo, ≤0 en el dibujo
    alfa = np.clip(1 - (verde - 25) / 130, 0, 1)
    rgb = a.copy(); rgb[..., 1] = np.minimum(g, np.maximum(r, b))   # sin reborde verde
    im = np.dstack([rgb, alfa * 255]).astype('uint8')
    lleno = alfa > .3
    fy = corte(lleno.sum(1), 3)
    for i, reino in enumerate(reinos):
        fila = lleno[fy[i]:fy[i + 1]]; cx = corte(fila.sum(0), 4)
        for j, tipo in enumerate(TIPOS):
            m = fila[:, cx[j]:cx[j + 1]]
            ys = np.flatnonzero(m.sum(1) > 1); xs = np.flatnonzero(m.sum(0) > 1)
            t = Image.fromarray(im[fy[i] + ys[0]:fy[i] + ys[-1] + 1, cx[j] + xs[0]:cx[j] + xs[-1] + 1], 'RGBA')
            t.thumbnail((LADO, LADO), Image.LANCZOS)
            q = Image.new('RGBA', (LADO, LADO))
            q.paste(t, ((LADO - t.width) // 2, (LADO - t.height) // 2))
            q.save(SALIDA / f'{reino}-{tipo}.webp', quality=88, method=6)


def huecos():
    """El hueco de cada marco: 32 puntos desde su centro, metidos un poco bajo el marco (coordenadas −19…19 del mapa)."""
    for f in sorted(SALIDA.glob('*-marco.webp')):
        m = np.asarray(Image.open(f).convert('RGBA'))[..., 3] > 128
        ys = np.flatnonzero(m.any(1)); pts = []
        for k in range(32):
            t = 2 * math.pi * k / 32; d = 0.0
            while True:
                x, y = 64 + d * math.cos(t), 64 + d * math.sin(t)
                if d > 62 or y > ys[-1] - 2 or m[int(y), int(x)]: break
                d += .5
            d += 3 if y <= ys[-1] - 2 else 0
            pts.append(f'{(d * math.cos(t)) * 38 / LADO:.1f},{(d * math.sin(t)) * 38 / LADO:.1f}')
        print(f"{f.stem[:-6]}:'{' '.join(pts)}',")


if __name__ == '__main__' and sys.argv[1] == 'huecos':
    huecos()
elif __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:5])
