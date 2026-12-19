"""Bushal: the shop in miniature. One gift box on the front stand is the last of its kind."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kit import *
start()
green = mat("Shop green", "#1d5a40", 0.5, grain=0.05, scale=70); deep = mat("Deep green", "#12382a", 0.5)
cream = mat("Cream", "#efe2ca", 0.85, grain=0.05, scale=60); gold = mat("Gold", "#e8c487", 0.34, 0.75)
wood = mat("Teak", "#8a5732", 0.5, grain=0.1, scale=14, vary=0.3, stretch=(1, 8, 1)); floor = mat("Boards", "#a8794d", 0.45, grain=0.1, scale=12, vary=0.3, stretch=(8, 1, 1))
stone = mat("Stone", "#a49a8a", 0.7, grain=0.15, scale=40, vary=0.08); street = tiles(mat("Street", "#8d8678", 0.34, grain=0.25, scale=26, vary=0.2, smudge=0.2), (1.15, 0.72), 0.014); render = mat("Render", "#2c5c48", 0.82, grain=0.18, scale=34, vary=0.1); card = mat("Card", "#c08c58", 0.85, grain=0.1, scale=60)
rust = mat("Rust", "#a85a3a", 0.85, grain=0.1, scale=120); leaf = mat("Leaf", "#3f7d4f", 0.6, vary=0.3, scale=8); clay = mat("Clay", "#b5694a", 0.85)
bulb = mat("Bulb", "#ffd9a0", 0.5, glow=9)
FABRIC = [mat(f"Fabric {i}", c, 0.95, grain=0.18, scale=150) for i, c in enumerate(["#8f4a3c", "#33523f", "#c49a5a", "#ece0ca", "#6c7f5e", "#a8664a", "#d9c3a0"])]
W, D, H = 3.6, 2.0, 2.5
ground(street, (8.5, 5.5), (0, -1.0), 0.3, 0.03)
# The shop is let into the wall of a longer street.
WY = -0.36
def facade(quads):
    v, f = [], []
    for x0, x1, z0, z1 in quads: i = len(v); v += [(x0, WY, z0), (x1, WY, z0), (x1, WY, z1), (x0, WY, z1)]; f.append((i, i + 1, i + 2, i + 3))
    return faded(put(mesh("wall", v, f), "wall", render, smooth=False), (0, WY, 1.2), (8.2, 4, 4.6), 0.3)
facade([(-8.2, -1.8, 0.03, 5.8), (1.8, 8.2, 0.03, 5.8), (-1.8, 1.8, 2.75, 5.8)])
box("body", (W, D, 0.12), (0, 0.35, 0.09), stone, 0.015); box("body", (W - 0.16, D - 0.12, 0.02), (0, 0.35, 0.16), floor, 0)
by = 0.35 + D / 2
box("body", (W, 0.08, H), (0, by - 0.04, 0.15 + H / 2), cream, 0.005)
for x in (-1, 1): box("body", (0.1, D, H), (x * (W / 2 - 0.05), 0.35, 0.15 + H / 2), green, 0.012)
box("body", (W + 0.16, D + 0.16, 0.12), (0, 0.35, 0.2 + H), green, 0.03, 3); box("body", (W + 0.2, D + 0.2, 0.03), (0, 0.35, 0.285 + H), gold, 0.008)
for x in range(-5, 6): box("body", (0.05, 0.05, 0.09), (x * 0.33, 0.35 - D / 2 - 0.06, 0.11 + H), gold, 0.006)
fy = 0.35 - D / 2
for x in (-W / 2 + 0.11, 0.62, W / 2 - 0.11): box("body", (0.14, 0.14, H), (x, fy, 0.15 + H / 2), green, 0.015)
box("body", (W, 0.12, 0.46), (0, fy - 0.02, H - 0.1), deep, 0.015, 3); box("body", (W - 0.14, 0.02, 0.36), (0, fy - 0.09, H - 0.1), green, 0.006)
text("body", "Bushal", 0.36, (0, fy - 0.105, H - 0.1), mat("Sign letters", "#f3dcae", 0.5), depth=0.014, font="serif", space=1.06)
# Shop window: a low panelled front, open above.
for i in range(3): box("body", (0.68, 0.08, 0.42), (-1.36 + i * 0.73, fy, 0.36), green, 0.01); box("body", (0.5, 0.02, 0.26), (-1.36 + i * 0.73, fy - 0.045, 0.36), deep, 0.006)
box("body", (2.3, 0.34, 0.05), (-0.62, fy + 0.1, 0.6), wood, 0.01)
# Striped awning with a scalloped edge.
n = 14
for k in range(n):
    x0, x1 = -W / 2 + W * k / n, -W / 2 + W * (k + 1) / n; m = cream if k % 2 else rust; ya, za, yb, zb = fy - 0.09, H - 0.34, fy - 0.82, H - 0.72
    seg = [(yb, zb), (yb - 0.005, zb - 0.1)]; mid = (x0 + x1) / 2; r = (x1 - x0) / 2
    v = [(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb), (x1, yb - 0.005, zb - 0.09)] + [(mid + r * math.cos(a), yb - 0.005, zb - 0.09 - 0.07 * math.sin(a)) for a in [math.pi * i / 8 for i in range(1, 8)]] + [(x0, yb - 0.005, zb - 0.09)]
    o = mesh("body", v, [(0, 3, 2, 1), tuple([2, 3] + list(range(len(v) - 1, 3, -1)))]); put(o, "body", m, smooth=False); s_ = o.modifiers.new("S", "SOLIDIFY"); s_.thickness = 0.014
for x in (-1.62, 1.62): tube("body", [(x, fy - 0.06, H - 0.75), (x, fy - 0.8, H - 0.74)], 0.014, gold)
# Shelves along the back with folded cloth, jars and boxes.
for z in (0.72, 1.18, 1.64):
    box("body", (W - 0.3, 0.42, 0.04), (0, by - 0.3, z), wood, 0.006); x = -W / 2 + 0.28
    while x < W / 2 - 0.3:
        t = random.random(); w = random.uniform(0.22, 0.34)
        if t < 0.6:
            for q in range(random.randint(2, 5)): box("body", (w, 0.3, 0.052), (x + w / 2 + random.uniform(-0.008, 0.008), by - 0.31, z + 0.048 + q * 0.054), random.choice(FABRIC), 0.018, 3)
        elif t < 0.8: w = 0.2; cyl("body", 0.08, 0.2, (x + 0.1, by - 0.31, z + 0.12), random.choice([clay, cream]), sides=32, r2=0.06, bevel=0.008); cyl("body", 0.05, 0.03, (x + 0.1, by - 0.31, z + 0.235), gold, sides=24)
        else: box("body", (w, 0.28, 0.2), (x + w / 2, by - 0.31, z + 0.12), card, 0.008); box("body", (0.03, 0.285, 0.204), (x + w / 2, by - 0.31, z + 0.12), gold, 0.001, 1)
        x += w + 0.06
# Rail with hanging garments.
tube("body", [(-1.62, 0.42, 1.72), (-1.62, 0.42, 1.78), (-0.35, 0.42, 1.78), (-0.35, 0.42, 0.18)], 0.016, gold, 12); tube("body", [(-1.62, 0.42, 1.74), (-1.62, 0.42, 0.18)], 0.016, gold, 12)
for k in range(8):
    x = -1.48 + k * 0.145; m = FABRIC[(k * 3) % 7]; L = random.uniform(0.82, 1.0)
    pr = [(0.05, 0), (0.2, -0.07), (0.24, -0.3), (0.16, -0.33), (0.17, -L), (-0.17, -L), (-0.16, -0.33), (-0.24, -0.3), (-0.2, -0.07), (-0.05, 0)]
    N = len(pr); v = [(x + d, 0.42 + a, 1.7 + b) for d in (-0.02, 0.02) for a, b in pr]
    o = mesh("body", v, [tuple(range(N)), tuple(range(2 * N - 1, N - 1, -1))] + [(i, N + i, N + (i + 1) % N, (i + 1) % N) for i in range(N)]); put(o, "body", m, 0.012, 2); tube("body", [(x, 0.42, 1.69), (x, 0.42, 1.8)], 0.005, gold, 6)
# Counter with a till, and the window display.
box("body", (1.0, 0.5, 0.78), (0.98, 0.55, 0.56), green, 0.015); box("body", (1.08, 0.58, 0.05), (0.98, 0.55, 0.97), wood, 0.012); box("body", (0.8, 0.02, 0.5), (0.98, 0.29, 0.56), deep, 0.006)
box("body", (0.3, 0.03, 0.22), (1.2, 0.5, 1.14), deep, 0.01, 2, (-0.3, 0, 0)); box("body", (0.18, 0.14, 0.02), (1.2, 0.54, 1.0), gold, 0.005)
for q in range(3): box("body", (0.34, 0.26, 0.05), (0.74, 0.55, 1.02 + q * 0.052), FABRIC[(q * 2) % 7], 0.018, 3)
for x, c, h in ((-1.45, 2, 4), (-1.02, 0, 3), (-0.2, 1, 5)):
    for q in range(h): box("body", (0.32, 0.24, 0.05), (x, fy + 0.1, 0.65 + q * 0.052), FABRIC[(c + q) % 7], 0.018, 3)
cyl("body", 0.09, 0.26, (-0.6, fy + 0.1, 0.755), clay, sides=36, r2=0.055, bevel=0.01)
# Pendant lamps, plants, parcels ready to go out, and the stand.
for x in (-0.95, 0.1, 1.05): tube("body", [(x, 0.15, H + 0.1), (x, 0.15, 2.2)], 0.006, deep, 6); cyl("body", 0.15, 0.12, (x, 0.15, 2.16), gold, sides=36, r2=0.04); ball("body", 0.045, (x, 0.15, 2.1), bulb); lamp((x, 0.15, 2.0), 14, "#ffcf92", 0.06)
for x, y, s in ((-1.98, -0.95, 1.0), (1.95, -0.78, 1.15)):
    cyl("body", 0.2 * s, 0.34 * s, (x, y, 0.05 + 0.17 * s), clay, sides=40, r2=0.24 * s, bevel=0.012)
    for k in range(16):
        a = k * 2.4; t = 0.5 + 0.5 * (k / 16); L = 0.55 * s * (1.2 - 0.5 * k / 16); base = Vector((x, y, 0.05 + 0.34 * s)); d = Vector((math.cos(a) * t * 0.75, math.sin(a) * t * 0.75, 1.05)).normalized(); sd = d.cross(Vector((0, 0, 1))).normalized() * 0.055 * s
        p = [base + d * L * q - Vector((0, 0, 0.35 * L * q * q)) for q in (0.15, 0.5, 0.8, 1.0)]
        put(mesh("body", [p[0], p[1] - sd, p[1] + sd, p[2] - sd * 0.8, p[2] + sd * 0.8, p[3]], [(0, 2, 1), (1, 2, 4, 3), (3, 4, 5)]), "body", leaf)
for x, y, s, r, z in ((1.28, -1.1, 0.42, 0.2, 0.05), (1.62, -1.28, 0.3, -0.3, 0.05), (1.3, -1.12, 0.28, -0.12, 0.05 + 0.336)):
    box("body", (s, s * 0.86, s * 0.8), (x, y, z + s * 0.4), card, 0.01, 2, (0, 0, r)); box("body", (0.05, s * 0.86 + 0.006, s * 0.8 + 0.005), (x, y, z + s * 0.4), cream, 0.001, 1, (0, 0, r))
cyl("body", 0.26, 0.5, (-0.62, -1.35, 0.3), deep, sides=56, bevel=0.015); cyl("body", 0.29, 0.04, (-0.62, -1.35, 0.565), gold, sides=56, bevel=0.01)
q = "item"; g2 = mat("Gift", "#b8434f", 0.5, grain=0.05, scale=90)
box(q, (0.34, 0.34, 0.26), (-0.62, -1.35, 0.718), g2, 0.012, 3, (0, 0, 0.3)); box(q, (0.36, 0.36, 0.06), (-0.62, -1.35, 0.86), g2, 0.01, 3, (0, 0, 0.3))
for a in (0.3, 0.3 + math.pi / 2): box(q, (0.05, 0.366, 0.31), (-0.62, -1.35, 0.742), gold, 0.002, 1, (0, 0, a))
for s_ in (-1, 1): tube(q, [(-0.62, -1.35, 0.9), (-0.62 + s_ * 0.08, -1.37, 0.98), (-0.62 + s_ * 0.14, -1.37, 0.95), (-0.62 + s_ * 0.09, -1.36, 0.9), (-0.62, -1.35, 0.9)], 0.014, gold, 10)
for x in (-2.55, 2.55):
    tube("body", [(x, WY, 2.2), (x, WY - 0.2, 2.25), (x, WY - 0.26, 2.12)], 0.014, gold, 10); cyl("body", 0.11, 0.2, (x, WY - 0.26, 2.02), gold, sides=32, r2=0.05); ball("body", 0.05, (x, WY - 0.26, 1.93), bulb); lamp((x, WY - 0.3, 1.84), 34, "#ffc684", 0.05)
for x in (-3.15, 3.3):
    cyl("body", 0.26, 0.5, (x, -0.85, 0.28), clay, sides=44, r2=0.32, bevel=0.015); tube("body", [(x, -0.85, 0.5), (x + 0.03, -0.85, 1.0), (x, -0.85, 1.5)], 0.03, wood, 8)
    foliage("body", (x, -0.85, 1.74), (0.44, 0.44, 0.48), leaf, 900, 0.115, mat("Heart", "#1d3d28", 0.9))
lamp((0, -0.2, 1.5), 60, "#ffc27a", 0.4); lamp((-1.0, -0.1, 1.2), 36, "#ffc27a", 0.3)
studio(1.0, "evening", power=0.36)
camera((-2.7, -11.2, 2.15), (0, 0, 1.42), 24)
build("shop", {"item": (-0.62, -1.35, 0.585)}, still=(1600, 1000), groups=[(None, ["item"], None), (["item"], [], None)])
