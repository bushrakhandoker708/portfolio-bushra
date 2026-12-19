"""Smaller copies of the scene stills and the artwork, for phones.

Run after adding or re-rendering one: python scripts/phone_images.py
Output: src/assets/small/<same name>.webp, picked up by name through srcset.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / "src" / "assets"
OUT = ROOT / "small"
OUT.mkdir(exist_ok=True)

def shrink(path, width, quality):
    im = Image.open(path)
    im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(OUT / path.name, quality=quality, method=6)
    return (OUT / path.name).stat().st_size

total = 0
for p in sorted((ROOT / "models").glob("*-still.webp")):
    if p.name != "minis-still.webp":
        total += shrink(p, 900, 72)
for kind in ("art", "craft", "render"):
    for p in sorted((ROOT / "img").glob(f"{kind}-*.webp")):
        total += shrink(p, 600, 70)
print(len(list(OUT.glob("*.webp"))), "pictures,", total // 1024, "KB")
