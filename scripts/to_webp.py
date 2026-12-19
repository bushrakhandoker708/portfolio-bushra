"""python scripts/to_webp.py <in> <out> <quality> [longest side]"""
import sys
from PIL import Image
im = Image.open(sys.argv[1])
if len(sys.argv) > 4: im.thumbnail((int(sys.argv[4]),) * 2, Image.LANCZOS)
im.convert("RGBA" if im.mode == "RGBA" else "RGB").save(sys.argv[2], "WEBP", quality=int(sys.argv[3]), method=6)
