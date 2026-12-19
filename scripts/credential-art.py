"""Takes a badge's own artwork out of its Open Badge PDF, unchanged: python scripts/credential-art.py <pdf> <id> x0 y0 x1 y1
The box is in PDF points and only needs to surround the artwork; the empty margin is trimmed evenly."""
import sys
import pymupdf
from PIL import Image

pdf, name, *box = sys.argv[1:]
pix = pymupdf.open(pdf)[0].get_pixmap(matrix=pymupdf.Matrix(7, 7), clip=pymupdf.Rect(*map(float, box)), alpha=True)
art = Image.frombytes("RGBa", (pix.width, pix.height), pix.samples).convert("RGBA")
art = art.crop(art.getchannel("A").getbbox())
side = max(art.size)
square = Image.new("RGBA", (side, side))
square.paste(art, ((side - art.width) // 2, (side - art.height) // 2))
for size, end in ((1024, ""), (320, ".sm")):
    square.resize((size, size), Image.LANCZOS).save(f"src/assets/credentials/{name}{end}.webp", lossless=True)
print(art.size)
