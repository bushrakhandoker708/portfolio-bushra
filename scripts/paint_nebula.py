"""Paints the sky behind the bubbles: one lit cloud, dust in front of it, edges black so it can be added to the night.

python scripts/paint_nebula.py  →  src/assets/img/nebula.webp
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, zoom

W, H = 1920, 1080
rng = np.random.default_rng(12)

def noise(cells, octaves=6, fall=0.52):
    out, amp, total = np.zeros((H, W)), 1.0, 0.0
    for o in range(octaves):
        ch, cw = max(2, int(cells * 2**o * H / W)), cells * 2**o
        grid = rng.random((ch + 3, cw + 3))
        y, x = np.mgrid[0:H, 0:W]
        out += amp * map_coordinates(grid, [y / H * ch + 1, x / W * cw + 1], order=3, mode="reflect")
        total += amp
        amp *= fall
    return out / total

def warp(img, dx, dy, k):
    y, x = np.mgrid[0:H, 0:W].astype(float)
    return map_coordinates(img, [y + (dy - 0.5) * k, x + (dx - 0.5) * k], order=1, mode="reflect")

ramp = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
a, b = noise(3), noise(3)
cloud = warp(warp(noise(4, 7), a, b, 620), noise(5), noise(5), 260)
veil = warp(noise(3, 7), b, a, 700)
dust = warp(noise(6, 7, 0.58), b, a, 420)
y, x = np.mgrid[0:H, 0:W]
u, v = x / W, y / H
# The lit heart of the cloud sits where the research bubble hangs; the cloud trails up to the left.
core = np.exp(-(((u - 0.62) / 0.15) ** 2 + ((v - 0.46) / 0.24) ** 2))
turn = np.deg2rad(-24)
p, q = (u - 0.56) * np.cos(turn) - (v - 0.47) * np.sin(turn) * 0.56, (u - 0.56) * np.sin(turn) + (v - 0.47) * np.cos(turn) * 0.56
band = np.exp(-((p / 0.42) ** 2 + (q / 0.13) ** 2))
body = ramp(cloud, 0.36, 0.68) * band
thin = ramp(veil, 0.4, 0.72) * np.exp(-((p / 0.5) ** 2 + (q / 0.2) ** 2))
dark = 1 - 0.8 * ramp(dust, 0.5, 0.66) * np.clip(band * 1.3, 0, 1)
col = lambda r, g, b: np.array([r, g, b])[None, None]
img = (body[..., None] * col(0.05, 0.1, 0.2) + thin[..., None] * col(0.028, 0.032, 0.08)
       + (core * (0.25 + 0.75 * body))[..., None] * col(0.07, 0.15, 0.27)
       + (body ** 2 * ramp(u, 0.6, 0.95))[..., None] * col(0.17, 0.09, 0.1)) * dark[..., None]
stars = np.zeros((H, W))
n = 900
sx, sy = rng.integers(0, W, n), rng.integers(0, H, n)
stars[sy, sx] = rng.random(n) ** 7
glow = gaussian_filter(stars, 0.8) * 2.2 + gaussian_filter(stars, 3) * 5
img += glow[..., None] * col(0.95, 0.95, 1.0) * 0.8
edge = np.clip(np.minimum.reduce([u, 1 - u, v, 1 - v]) / 0.16, 0, 1)
img *= (edge * edge * (3 - 2 * edge))[..., None]
img = np.clip(img, 0, 1) ** (1 / 1.5) + (rng.random((H, W, 1)) - 0.5) / 255
out = Path(__file__).resolve().parent.parent / "src/assets/img/nebula.webp"
Image.fromarray((np.clip(img, 0, 1) * 255).astype("uint8")).save(out, quality=82, method=6)
print(out.stat().st_size // 1024, "KB")
