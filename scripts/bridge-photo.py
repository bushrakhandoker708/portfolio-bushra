"""The bridge photo at the sizes the pages need.

python scripts/bridge-photo.py <original photo>

Screens with fine pixels show the photo larger than it was taken. Enlarging it here, with Lanczos and a light
sharpening of the brightness alone, looks crisper than leaving it to the browser. Nothing is redrawn or invented.
A larger original is used as it is and only made smaller.
"""
import sys
from pathlib import Path

from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "src/assets/img"
FULL = (3200, 1800)
# The crops, measured on a 1600 by 900 photo.
CROPS = {"bridge-md": (330, 120, 1290, 890), "bridge-sm": (492, 165, 1024, 880)}


def crisp(im):
    y, cb, cr = im.convert("YCbCr").split()
    y = y.filter(ImageFilter.UnsharpMask(radius=2.2, percent=85, threshold=2)).filter(ImageFilter.UnsharpMask(radius=0.9, percent=45, threshold=2))
    return Image.merge("YCbCr", (y, cb, cr)).convert("RGB")


source = Image.open(sys.argv[1]).convert("RGB")
full = source.resize(FULL, Image.LANCZOS)
if source.width < FULL[0]:
    full = crisp(full)
full.save(OUT / "bridge-lg.webp", quality=84, method=6)
full.resize((1600, 900), Image.LANCZOS).save(OUT / "bridge.webp", quality=90, method=6)
for name, box in CROPS.items():
    full.crop(tuple(2 * v for v in box)).save(OUT / f"{name}.webp", quality=82, method=6)
