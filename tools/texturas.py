"""
Genera las texturas procedurales (repetibles) de la escena en public/tex/.
Uso: python tools/texturas.py
"""

import os

import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(AQUI, "..", "public", "tex"))
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(42)


def ruido(n, beta=2.0, seed=None):
    """Ruido 1/f^beta periódico (se repite sin costuras)."""
    r = np.random.default_rng(seed)
    f = np.fft.fftfreq(n)
    fx, fy = np.meshgrid(f, f)
    k = np.sqrt(fx**2 + fy**2)
    k[0, 0] = 1
    espectro = (r.normal(size=(n, n)) + 1j * r.normal(size=(n, n))) / k ** (beta / 2)
    espectro[0, 0] = 0
    x = np.real(np.fft.ifft2(espectro))
    x -= x.min()
    return x / x.max()


def normal_desde_altura(h, fuerza=2.0):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * fuerza
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * fuerza
    nz = np.ones_like(h)
    n = np.stack([-gx, gy, nz], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return ((n * 0.5 + 0.5) * 255).astype(np.uint8)


def guardar(nombre, arr, q=90):
    if arr.ndim == 2:
        arr = (np.clip(arr, 0, 1) * 255).astype(np.uint8)
        img = Image.fromarray(arr, "L").convert("RGB")
    elif arr.dtype != np.uint8:
        img = Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8), "RGB")
    else:
        img = Image.fromarray(arr, "RGB")
    img.save(os.path.join(OUT, nombre + ".webp"), "WEBP", quality=q)


def rgb(gris, c0, c1):
    c0, c1 = np.array(c0) / 255, np.array(c1) / 255
    return c0 + (c1 - c0) * gris[..., None]


N = 512

# ---------- estuco (paredes): gris claro, se tiñe con el color del material
h = 0.55 * ruido(N, 1.2, 1) + 0.45 * ruido(N, 2.6, 2)
moteado = (rng.random((N, N)) > 0.985) * rng.random((N, N)) * 0.25
alb = 0.88 + 0.12 * ruido(N, 2.2, 3) - moteado
guardar("estuco", alb)
guardar("estuco_n", normal_desde_altura(h, 6.0))

# ---------- concreto (techo, base, acera)
h = 0.6 * ruido(N, 1.6, 4) + 0.4 * ruido(N, 3.0, 5)
manchas = ruido(N, 3.2, 6)
poros = (rng.random((N, N)) > 0.992).astype(float)
alb = 0.72 + 0.18 * ruido(N, 1.4, 7) - 0.12 * (manchas > 0.65) * (manchas - 0.65) * 3 - 0.3 * poros
guardar("concreto", np.clip(alb, 0, 1))
guardar("concreto_n", normal_desde_altura(h - poros * 0.3, 4.0))

# ---------- losetas del balcón (2x2 losetas de 30 cm por textura de 60 cm)
y, x = np.mgrid[0:N, 0:N] / N
lado = 2
fx, fy = (x * lado) % 1, (y * lado) % 1
junta = ((fx < 0.025) | (fx > 0.975) | (fy < 0.025) | (fy > 0.975)).astype(float)
idx = (np.floor(x * lado) + np.floor(y * lado) * lado).astype(int)
var_loseta = np.array([0.0, 0.05, -0.04, 0.03])[idx % 4]
veta = ruido(N, 2.0, 8)
base = 0.75 + var_loseta + 0.12 * veta
col = rgb(np.clip(base, 0, 1), (120, 70, 50), (226, 168, 128))  # barro / terracota
col = col * (1 - junta[..., None] * 0.55) + junta[..., None] * np.array([0.62, 0.6, 0.56]) * 0.55
guardar("losa", np.clip(col, 0, 1))
guardar("losa_n", normal_desde_altura(-junta * 0.6 + veta * 0.05, 3.0))

# ---------- madera (puerta)
y, x = np.mgrid[0:N, 0:N] / N
d = ruido(N, 2.5, 9)
vetas = 0.5 + 0.5 * np.sin((x * 28 + d * 3.0) * np.pi * 2)
fino = ruido(N, 1.0, 10)
g = 0.55 * vetas + 0.3 * d + 0.15 * fino
guardar("madera", rgb(g, (70, 38, 20), (150, 92, 52)))
guardar("madera_n", normal_desde_altura(vetas * 0.4 + fino * 0.2, 2.0))

# ---------- grama
M = 1024
g1 = ruido(M, 1.0, 11)
g2 = ruido(M, 2.4, 12)
hojas = rng.random((M, M)) ** 3
g = 0.45 * g1 + 0.35 * g2 + 0.2 * hojas
guardar("grama", rgb(g, (48, 70, 30), (124, 150, 70)))
guardar("grama_n", normal_desde_altura(g1 * 0.6 + hojas * 0.4, 5.0), q=70)

# ---------- PETG impreso en 3D: líneas de capa horizontales (normal map)
y, x = np.mgrid[0:256, 0:256] / 256
capas = np.abs(np.sin(y * np.pi * 32)) ** 0.6
irreg = ruido(256, 2.0, 13) * 0.15
guardar("petg_n", normal_desde_altura(capas * 0.5 + irreg, 2.5))
guardar("petg", 0.94 + 0.06 * capas)

# ---------- rayado de sección (estilo AutoCAD ANSI31)
S = 256
y, x = np.mgrid[0:S, 0:S]
lineas = (((x + y) % 32) < 3).astype(float)
col = np.ones((S, S, 3)) * np.array([0.96, 0.93, 0.86])
col = col * (1 - lineas[..., None]) + lineas[..., None] * np.array([0.12, 0.12, 0.14])
guardar("rayado", col)


# ---------- medios filtrantes (cara del corte)
def granos(n, densidad, tam, seed, c0, c1, fondo):
    r = np.random.default_rng(seed)
    img = np.ones((n, n, 3)) * np.array(fondo) / 255
    yy, xx = np.mgrid[0:n, 0:n]
    cnt = int(n * n * densidad)
    cx, cy = r.integers(0, n, cnt), r.integers(0, n, cnt)
    rad = r.uniform(tam * 0.6, tam * 1.2, cnt)
    tono = r.random(cnt)
    for i in range(cnt):
        x0, y0, rr = cx[i], cy[i], rad[i]
        R = int(rr) + 1
        sx = slice(max(0, x0 - R), min(n, x0 + R + 1))
        sy = slice(max(0, y0 - R), min(n, y0 + R + 1))
        m = (xx[sy, sx] - x0) ** 2 + (yy[sy, sx] - y0) ** 2 <= rr * rr
        c = (np.array(c0) + (np.array(c1) - np.array(c0)) * tono[i]) / 255
        img[sy, sx][m] = c
    return img


guardar("arena_gruesa", granos(256, 0.03, 4, 14, (150, 110, 60), (215, 180, 120), (120, 90, 50)))
guardar("arena_fina", granos(256, 0.25, 1.4, 15, (200, 175, 130), (240, 222, 180), (190, 165, 120)))
guardar("carbon", granos(256, 0.04, 5, 16, (20, 20, 22), (70, 70, 75), (12, 12, 14)))
guardar("grava", granos(256, 0.02, 9, 17, (95, 95, 98), (175, 170, 165), (60, 58, 56)))
y, x = np.mgrid[0:256, 0:256] / 256
fibras = 0.85 + 0.15 * np.abs(np.sin((x * 40 + ruido(256, 2, 18) * 4) * np.pi))
guardar("membrana", fibras)

print("Texturas en", OUT)

# ---------- estuco ya teñido (para Blender / glTF, sin nodos de mezcla)
alb = np.array(Image.open(os.path.join(OUT, "estuco.webp")).convert("L"), dtype=float) / 255
for nombre, c in {
    "estuco_rosa": (242, 163, 179),
    "estuco_amarillo": (246, 196, 69),
    "estuco_blanco": (240, 236, 228),
    "estuco_zocalo": (176, 120, 128),
}.items():
    guardar(nombre, alb[..., None] * np.array(c) / 255)

# ---------- malla perforada (placas de distribución)
S = 256
y, x = np.mgrid[0:S, 0:S]
huecos = (((x % 16) - 8) ** 2 + ((y % 16) - 8) ** 2) < 20
col = np.ones((S, S, 3)) * np.array([0.82, 0.84, 0.86])
col[huecos] = np.array([0.18, 0.2, 0.22])
guardar("malla", col)
