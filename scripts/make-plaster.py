"""Makes the wall behind every page: a soft patina and a seamless grain. No source pictures.
   python scripts/make-plaster.py"""
import numpy as np
from PIL import Image
rng = np.random.default_rng(7)

def blur(a, sx, sy):  # wraps, so what it makes can be tiled
    h, w = a.shape
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * np.pi**2 * ((fx * sx) ** 2 + (fy * sy) ** 2)), s=a.shape)

def field(h, w, layers):
    out = np.zeros((h, w))
    for sx, sy, k in layers:
        f = blur(rng.standard_normal((h, w)), sx, sy)
        out += k * f / f.std()
    return out / out.std()

# The patina: olive-charcoal plaster, rubbed lighter here and there, with a trace of bronze. It repeats downwards without a seam.
W, H = 1600, 2200
y, x = np.mgrid[0:H, 0:W]; x = x / W; y = y / H
trowel = field(H, W, [(150, 60, 1.0), (60, 18, 0.55), (24, 6, 0.28), (7, 3, 0.1)])
rub = field(H, W, [(220, 120, 1.0), (50, 34, 0.3)])
def light(cx, cy, rx, ry): d = np.abs(y - cy); d = np.minimum(d, 1 - d); return np.exp(-(((x - cx) / rx) ** 2 + (d / ry) ** 2))
lit = light(0.9, 0.04, 0.42, 0.2)
low = light(0.06, 0.48, 0.42, 0.18) * 1.4 + light(0.8, 0.72, 0.3, 0.1) * 0.5
tone = np.clip(0.1 + 0.055 * trowel + lit * (0.5 + 0.16 * rub) + low * (0.16 + 0.08 * rub), 0, 1)[..., None]
bronze = np.clip(0.5 + 0.28 * rub, 0, 1)[..., None] * lit[..., None]
dark, mid, warm = np.array([16, 16, 12.5]), np.array([62, 60, 49]), np.array([104, 82, 56])
img = dark * (1 - tone) + (mid * (1 - 0.62 * bronze) + warm * 0.62 * bronze) * tone
img += rng.uniform(-0.6, 0.6, img.shape)
wall = Image.fromarray(np.clip(img, 0, 255).astype("uint8"))
wall.save("src/assets/plaster/wall.webp", quality=84, method=6)

# The grain: fine fibres and pits, light and dark, in a tile that repeats without a seam.
N = 256
g = field(N, N, [(0.75, 0.45, 1.0), (3.2, 0.6, 0.5), (0.6, 2.6, 0.3), (9, 5, 0.35)])
a = np.clip(np.abs(g) * 13, 0, 46)
tile = np.zeros((N, N, 4), "uint8"); tile[..., :3] = np.where(g[..., None] > 0, [236, 226, 205], [0, 0, 0]); tile[..., 3] = np.round(np.where(g > 0, a * 0.62, a) / 9) * 9
Image.fromarray(tile).save("src/assets/plaster/grain.webp", lossless=True, quality=100, method=6)
