"""Prepares the original figures of the diffusion study for the website.

    python scripts/diffusion_figures.py <mnist-diffusion-transformer clone>

1. Saves each figure as lossless WebP. No pixel is changed.
2. Reads the brightness at the centre of each of the 28 x 28 cells in `denoising.png`, and the
   colour of each of the 7 x 7 cells in the five attention figures of the notebook. They draw every value as a flat square.
   The result is what the printed figure shows: 256 grey levels, or the nearest step of a colour scale.
   The original tensors were not saved, and these readings must never be presented as them.
"""
import base64, io, json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

repo = Path(sys.argv[1]); root = Path(__file__).resolve().parents[1]
figures = root / "src/diffusion/figures"; figures.mkdir(parents=True, exist_ok=True)
revision = subprocess.check_output(["git", "-C", str(repo), "rev-parse", "HEAD"], text=True).strip()
sizes = {}
for path in sorted((repo / "figures").glob("*.png")):
    image = Image.open(path).convert("RGB"); sizes[path.stem] = image.size
    image.save(figures / f"{path.stem}.webp", lossless=True, quality=100, method=6)
    assert (np.asarray(Image.open(figures / f"{path.stem}.webp").convert("RGB")) == np.asarray(image)).all(), path

def panels(grey, rows, cols):
    """The squares of a figure: runs of columns and rows that are not white."""
    def runs(line):
        on = np.flatnonzero(np.diff(np.r_[0, line.astype(int), 0])); return [(a, b) for a, b in zip(on[::2], on[1::2]) if b - a > 100]
    dark = grey < 128; x = runs(dark.sum(0) > 60); y = runs(dark.sum(1) > 60)
    assert len(x) == cols and len(y) == rows, (x, y); return x, y

def cells(a, x, y, n):
    cx = (x[0] + (np.arange(n) + 0.5) * (x[1] - x[0]) / n).astype(int); cy = (y[0] + (np.arange(n) + 0.5) * (y[1] - y[0]) / n).astype(int)
    return a[np.ix_(cy, cx)]

image = np.asarray(Image.open(repo / "figures/denoising.png").convert("L")); xs, ys = panels(image, 5, 4)
digits = [{"label": label, **{kind: base64.b64encode(cells(image, xs[c], ys[r], 28).astype(np.uint8).tobytes()).decode() for c, kind in enumerate(("clean", "noisy", "cnn", "transformer"))}} for r, label in enumerate((7, 2, 1, 0, 4))]

import matplotlib
viridis = matplotlib.colormaps["viridis"](np.linspace(0, 1, 256))[:, :3] * 255

# The notebook keeps five attention figures. The repository's attention.png is the second of them.
notebook = json.loads((repo / "denoising.ipynb").read_text(encoding="utf8"))
def outputs(start):
    cell = next(c for c in notebook["cells"] if c["cell_type"] == "code" and start in "".join(c["source"]))
    return [Image.open(io.BytesIO(base64.b64decode(o["data"]["image/png"]))).convert("RGB") for o in cell["outputs"] if "image/png" in o.get("data", {})]
def grids(image):
    colour = np.asarray(image).astype(float); heads = []; step = 254 / 7
    for left in (534, 797, 1059, 1321):
        grid = []
        for r in range(7):
            for c in range(7):
                p = colour[int(61 + (r + 0.2) * step), int(left + (c + 0.2) * step)]; d = ((viridis - p) ** 2).sum(1); assert d.min() < 12, (r, c, p); grid.append(int(d.argmin()))
        heads.append(grid)
    # Every row of attention weights adds up to one, so each head gives the top of the colour scale again.
    tops = [255 / sum(h) for h in heads]; print("  top of the colour scale, from each head:", [round(t, 4) for t in tops]); assert max(tops) / min(tops) < 1.07
    return {"top": round(float(np.mean(tops)), 4), "heads": heads}
found = outputs("def visualise_attention"); assert len(found) == 5; assert (np.asarray(found[1]) == np.asarray(Image.open(repo / "figures/attention.png").convert("RGB"))).all()
attention = []
for image, step, label in zip(found, (25, 100, 175, 100, 100), (7, 7, 7, 2, 1)):
    print(f"attention, step {step}, digit {label}"); attention.append({"step": step, "digit": label, **grids(image)})
    if step != 100 or label != 7: name = f"attention-t{step}-digit{label}"; sizes[name] = image.size; image.save(figures / f"{name}.webp", lossless=True, quality=100, method=6)
(root / "src/data/diffusion/read.json").write_text(json.dumps({
    "about": "Made by scripts/diffusion_figures.py. Read from the pixels of published figures, not from model tensors.",
    "revision": revision, "step": 100, "digits": digits, "query": 24, "attention": attention, "sizes": sizes,
    "panels": {"denoising": {"x": xs, "y": ys}},
}, separators=(",", ":"), default=int), encoding="utf8")
