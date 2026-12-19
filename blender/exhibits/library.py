"""BookVerse: a reading room. Every book is modelled on its own; one leaf of the open book turns, with a shape key for its bend."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kit import *
start()
wood = mat("Walnut", "#6a4329", 0.45, grain=0.12, scale=14, vary=0.35, stretch=(1, 1, 8))
pale = mat("Oak", "#a77a4e", 0.5, grain=0.1, scale=14, vary=0.25, stretch=(8, 1, 1))
wall = mat("Plaster", "#3a2623", 0.9, grain=0.05)
brass = mat("Brass", "#d8b87c", 0.28, 1.0)
page = mat("Pages", "#f6efdf", 0.85)
glow = mat("Lamp glass", "#ffd89c", 0.5, glow=7)
rug = mat("Rug", "#5d2630", 0.95, grain=0.5, scale=160)
ink = mat("Print", "#4b4742", 0.8)
CLOTH = [mat(f"Cloth {i}", c, 0.75, grain=0.08, scale=90) for i, c in enumerate(["#6f2a30", "#274450", "#a98248", "#37493a", "#453c58", "#93573a", "#d2c4a6", "#2a3247", "#745f6c", "#5c6f74"])]
W, HT, D = 4.6, 3.5, 0.62
ground(tiles(mat("Floorboards", "#6b452c", 0.34, grain=0.14, scale=11, vary=0.3, stretch=(0.8, 9, 1), smudge=0.2), (2.4, 0.26), 0.006, 0.37, 0.6, 0.14), (7.4, 4.6), (0, -0.8), 0.3)
faded(put(mesh("wall", [(-7.4, 0.94, 0), (7.4, 0.94, 0), (7.4, 0.94, 5.6), (-7.4, 0.94, 5.6)], [(0, 1, 2, 3)]), "wall", mat("Panelling", "#4a2a26", 0.8, grain=0.12, scale=30, vary=0.1), smooth=False), (0, 0.94, 1.9), (7.4, 4, 3.7), 0.35)
box("body", (W, 0.08, HT), (0, 0.95, HT / 2), wall, 0.01)
back = 0.91
for x in (-W / 2 + 0.04, -0.78, 0.78, W / 2 - 0.04): box("body", (0.08, D, HT), (x, back - D / 2, HT / 2), wood, 0.012)
shelf_z = [0.08, 0.76, 1.4, 2.04, 2.68]
for x0, x1, zs in ((-W / 2, -0.78, shelf_z), (0.78, W / 2, shelf_z), (-0.78, 0.78, [0.08, 2.04, 2.68])):
    for z in zs: box("body", (x1 - x0, D - 0.04, 0.06), ((x0 + x1) / 2, back - D / 2, z), wood, 0.008)
box("body", (W + 0.16, D + 0.12, 0.14), (0, back - D / 2, HT + 0.02), wood, 0.03, 3)
box("body", (W + 0.08, D + 0.05, 0.025), (0, back - D / 2 - 0.02, HT - 0.07), brass, 0.006)
box("body", (W + 0.04, D + 0.06, 0.1), (0, back - D / 2, 0.03), wood, 0.015)
def book(part, x, z, w, h, d, m, lean=0, y=None):
    """A spine, two boards and a block of pages set back from them."""
    yy = back - 0.1 - d / 2 - random.uniform(0, 0.05) if y is None else y
    g = [box(part, (w * 0.16, d, h), (-w * 0.42, 0, h / 2), m, 0.004, 1), box(part, (w * 0.16, d, h), (w * 0.42, 0, h / 2), m, 0.004, 1),
         box(part, (w, 0.02, h), (0, -d / 2, h / 2), m, 0.008, 2), box(part, (w * 0.74, d - 0.03, h - 0.03), (0, 0.002, h / 2), page, 0, 1)]
    if random.random() < 0.6:
        for zz in (0.16, 0.84): g.append(box(part, (w * 1.01, 0.022, 0.012), (0, -d / 2 - 0.0012, h * zz), brass, 0, 1))
    M = Matrix.Translation((x, yy - 0.12, z)) @ Matrix.Rotation(lean, 4, "Y")
    for o in g: o.matrix_world = M @ o.matrix_world @ Matrix.Translation(o.location) if False else M @ Matrix.Translation(o.location)
def row(x0, x1, z, room):
    x = x0
    while x < x1 - 0.1:
        if random.random() < 0.07: x += random.uniform(0.08, 0.22); continue
        w, h, d = random.uniform(0.05, 0.12), random.uniform(0.55, 0.92) * room, random.uniform(0.3, 0.4)
        if x + w > x1: break
        lean = 0.14 if random.random() < 0.05 else 0
        book("books", x + w / 2 + lean * h / 2, z, w, h, d, random.choice(CLOTH), lean)
        x += w + 0.004 + lean * h
for a, b, zs in ((-W / 2 + 0.1, -0.84, shelf_z), (0.84, W / 2 - 0.1, shelf_z), (-0.72, 0.72, [2.04, 2.68])):
    for i, z in enumerate(zs): row(a, b, z + 0.03, 0.56 if z < 2.6 else 0.62)
# The book a reader takes down.
book("pick", 1.44, 1.43 - 0.0, 0.15, 0.56, 0.4, mat("Cloth pick", "#e3a646", 0.6, grain=0.06, scale=90), y=0.28)
# Window seat in the middle bay, with a round window behind it.
cyl("body", 0.52, 0.04, (0, back - 0.02, 1.28), brass, (math.pi / 2, 0, 0), 64, bevel=0.01)
cyl("body", 0.47, 0.05, (0, back - 0.025, 1.28), mat("Moonlight", "#8fb4ff", 0.5, glow=2.2), (math.pi / 2, 0, 0), 64)
for a in (0, math.pi / 2): box("body", (0.95, 0.03, 0.025), (0, back - 0.06, 1.28), brass, 0.004, 1, (0, a, 0))
box("body", (1.42, D + 0.1, 0.36), (0, back - D / 2 - 0.05, 0.28), wood, 0.015); box("body", (1.38, D + 0.06, 0.12), (0, back - D / 2 - 0.05, 0.52), rug, 0.05, 4)
for x, c in ((-0.45, "#d08a4e"), (0.42, "#3f6a72")): box("body", (0.42, 0.14, 0.4), (x, back - 0.2, 0.76), mat("Cushion" + c, c, 0.95, grain=0.3, scale=90), 0.07, 5, (-0.25, 0, 0.1 * x))
# Ladder on a brass rail.
tube("body", [(-W / 2 + 0.05, 0.2, 2.62), (-0.8, 0.2, 2.62)], 0.018, brass)
for x in (-1.75, -1.35): tube("body", [(x, -0.28, 0.0), (x, 0.2, 2.64)], 0.026, pale, 12)
for k in range(8): z = 0.28 + k * 0.3; y = -0.28 + 0.48 * z / 2.64; tube("body", [(-1.75, y, z), (-1.35, y, z)], 0.018, pale, 8)
# Table, lamp and the open book.
cyl("body", 0.78, 0.06, (0.35, -1.25, 0.82), wood, sides=72, bevel=0.015); cyl("body", 0.07, 0.78, (0.35, -1.25, 0.42), wood, sides=24); cyl("body", 0.36, 0.05, (0.35, -1.25, 0.03), wood, sides=48, bevel=0.015)
box("body", (3.6, 2.0, 0.014), (0.25, -1.15, 0.008), rug, 0.004, 1, (0, 0, 0.05)); box("body", (3.3, 1.7, 0.004), (0.25, -1.15, 0.0165), mat("Rug field", "#7a3a3c", 0.95, grain=0.5, scale=160), 0, 1, (0, 0, 0.05)); box("body", (3.16, 1.56, 0.004), (0.25, -1.15, 0.0185), rug, 0, 1, (0, 0, 0.05))
cyl("body", 0.12, 0.03, (0.86, -1.02, 0.865), brass, sides=40, bevel=0.006); tube("body", [(0.86, -1.02, 0.86), (0.86, -1.02, 1.36), (0.74, -1.08, 1.46)], 0.014, brass, 12)
cyl("body", 0.17, 0.17, (0.7, -1.1, 1.4), mat("Shade", "#2c5e4e", 0.4), (0, 0.25, 0.3), 40, r2=0.07); ball("body", 0.045, (0.69, -1.1, 1.34), glow)
lamp((0.67, -1.12, 1.27), 12, "#ffcf94", 0.06)
for k, (w, c) in enumerate(((0.36, 1), (0.32, 4), (0.28, 2))): box("body", (w, w * 0.72, 0.06), (-0.12, -0.85, 0.885 + k * 0.062), CLOTH[c], 0.008, 2, (0, 0, 0.3 - k * 0.35))
B = Matrix.Translation((0.24, -1.42, 0.86)) @ Matrix.Rotation(0.16, 4, "Z")
PWD, PH = 0.4, 0.56
def sheetmesh(part, side, lift, z, material, nx=14, ny=2, thick=0.0, up=1):
    """A page block side that rises from the fold and falls to the edge, as bound paper does."""
    f_ = lambda t: lift * (math.sin(min(1, t * 2.6) * math.pi / 2) * (1 - 0.55 * t))
    v = [B @ Vector((side * t * PWD, -PH / 2 + PH * j / ny, z + f_(t))) for j in range(ny + 1) for t in [i / nx for i in range(nx + 1)]]
    q = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    if side < 0: q = [tuple(reversed(a)) for a in q]
    o = mesh(part, v, q); put(o, part, material, smooth=True)
    return o, f_
for side in (-1, 1):
    g = box("body", (PWD + 0.03, PH + 0.04, 0.014), (0, 0, 0), CLOTH[1], 0.004); g.matrix_world = B @ Matrix.Translation((side * (PWD + 0.03) / 2, 0, 0.007))
    o, f_ = sheetmesh("body", side, 0.07, 0.014, page); s_ = o.modifiers.new("Solidify", "SOLIDIFY"); s_.thickness = 0.02; s_.offset = -1
    for k in range(11):
        yy = PH / 2 - 0.07 - k * 0.042; x0, x1 = (0.07, 0.36 if k % 4 != 3 else 0.24)
        n = 8; pts = [(side * (x0 + (x1 - x0) * i / n) if side > 0 else side * (0.43 - (x0 + (x1 - x0) * i / n))) for i in range(n + 1)]
        v = []
        for p in pts:
            h = 0.0155 + f_(abs(p) / PWD); v += [B @ Vector((p, yy, h)), B @ Vector((p, yy + 0.012, h))]
        put(mesh("body", v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]), "body", ink, smooth=False)
# The turning leaf, hinged at the fold. Shape key "bend" curls it as it lifts.
nx, ny = 16, 3
def leaf(bend): return [B @ Vector((math.sin(0) + PWD * 0.985 * t, -PH / 2 + 0.01 + (PH - 0.02) * j / ny, 0.018 + 0.07 * (math.sin(min(1, t * 2.6) * math.pi / 2) * (1 - 0.55 * t)) * (1 - bend) + bend * 0.16 * math.sin(t * math.pi * 0.95) * t)) for j in range(ny + 1) for t in [i / nx for i in range(nx + 1)]]
q = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
o = mesh("leaf", leaf(0), q); put(o, "leaf", page)
o.shape_key_add(name="Basis"); k = o.shape_key_add(name="bend")
for p, c in zip(k.data, leaf(1)): p.co = c
studio(1.0, "night", power=0.42)
for x in (-1.6, 0, 1.6): area((x, -0.5, 4.1), (x, 0.6, 1.2), 0.5, 60, "#ffcf94")
area((0, -2.4, 4.6), (0, 0.6, 1.4), 2.2, 160, "#ffd9a8")
camera((-2.9, -11.2, 2.7), (0.05, 0, 1.66), 25)
build("library", {"leaf": B @ Vector((0, 0, 0.018)), "pick": (1.44, 0.2, 1.43)}, own_uv=(), still=(1600, 1000), groups=[(None, ["leaf", "pick"], None), (["pick"], ["leaf"], None), (["leaf"], [], None)])
