"""HEXALOCK: the team's dashboard has a 3 x 2 cabinet, a message display and a 12-key pad. This follows that layout."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kit import *
start()
slate = mat("Slate", "#a3afb3", 0.36, 0.92, grain=0.05, scale=60, stretch=(40, 1, 0.6), vary=0.05, smudge=0.06)
dark = mat("Dark steel", "#2a3336", 0.46, 0.75, grain=0.04, scale=90, smudge=0.07)
inner = mat("Inside", "#5d6d74", 0.7)
copper = mat("Copper", "#8c979a", 0.26, 1.0)
ivory = mat("Ivory", "#f2eee2", 0.6)
steel = mat("Steel", "#b8c4c9", 0.25, 1.0)
card = mat("Card", "#b98655", 0.85, grain=0.12, scale=60, vary=0.12)
tape = mat("Tape", "#e2c79a", 0.4)
paper = mat("Label", "#f4f1ea", 0.8)
ink = mat("Ink", "#14181d", 0.7)
W, H, D = 1.06, 1.3, 0.95
PX, PZ = 1.16, 1.4
BASE = 1.12
cells = [((c - 1) * PX, BASE + 0.1 + H / 2 + (1 - r) * PZ) for r in range(2) for c in range(3)]
concrete = tiles(mat("Concrete", "#4a5052", 0.36, grain=0.18, scale=18, vary=0.22, smudge=0.24), (2.6, 2.6), 0.008, 0, 0.5, 0.05)
ground(concrete, (7.2, 4.8), (0, -0.6), 0.3)
# Behind it, ribbed cladding.
v, f = [], []; N = 96
for k in range(N + 1):
    x = -7 + 14 * k / N; y = 0.95 + (0.09 if k % 4 in (0, 1) else 0)
    v += [(x, y, 0), (x, y, 6.2)]
    if k: i = 2 * k; f.append((i - 2, i, i + 1, i - 1))
faded(put(mesh("wall", v, f), "wall", mat("Cladding", "#39454a", 0.42, 0.7, grain=0.03, scale=40, vary=0.05, smudge=0.1), smooth=False), (0, 0.95, 2.2), (7, 4, 4.0), 0.3)
total_w, total_h = PX * 3 + 0.1, PZ * 2 + 0.1
mid = BASE + total_h / 2
box("body", (total_w, 0.06, total_h), (0, D / 2 - 0.03, mid), inner)
for i in range(4): box("body", (0.1, D, total_h), ((i - 1.5) * PX, 0, mid), slate, 0.014)
for i in range(3): box("body", (total_w, D, 0.1), (0, 0, BASE + 0.05 + i * PZ), slate, 0.014)
box("body", (total_w + 0.14, D + 0.1, 0.1), (0, 0, BASE + total_h + 0.05), dark, 0.03, 3)
box("body", (total_w + 0.06, 0.03, 0.035), (0, -D / 2 - 0.04, BASE + total_h + 0.02), copper, 0.008)
# Stand, with the console leaning towards the visitor.
box("body", (total_w, D, BASE - 0.02), (0, 0, BASE / 2), dark, 0.03, 3)
tilt = 0.42
def onto(u, v, out=0.0):
    """A point on the sloping console: u across, v up the slope, out away from it."""
    c, s_ = math.cos(tilt), math.sin(tilt)
    return (u, -D / 2 - 0.36 + v * s_ - out * c, 0.5 + v * c + out * s_)
lean = (-tilt, 0, 0)
wedge = mesh("wedge", [(x, y, z) for x in (-1.5, 1.5) for (y, z) in ((-D / 2 + 0.02, 0.02), (-D / 2 - 0.62, 0.02), (-D / 2 - 0.62, 0.12), (-D / 2 + 0.02, 1.07))],
             [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
put(wedge, "body", slate, 0.02, 3)
tilt = math.atan2(0.64, 0.95)
def onto(u, v, out=0.0):
    c, s_ = math.cos(tilt), math.sin(tilt)
    return (u, -D / 2 - 0.62 + v * s_ - out * c, 0.12 + v * c + out * s_)
lean = (-tilt, 0, 0)
box("body", (1.52, 0.04, 0.84), onto(-0.62, 0.58, 0.01), copper, 0.02, 3, lean)
box("body", (1.46, 0.05, 0.78), onto(-0.62, 0.58, 0.016), dark, 0.018, 3, lean)
u0, v0, u1, v1 = -0.62 - 0.66, 0.26, -0.62 + 0.66, 0.9
scr = mesh("screen", [onto(u0, v0, 0.048), onto(u1, v0, 0.048), onto(u1, v1, 0.048), onto(u0, v1, 0.048)], [(0, 1, 2, 3)])
uv = scr.data.uv_layers.new(name="src")
for loop, c in zip(uv.data, [(0, 0), (1, 0), (1, 1), (0, 1)]): loop.uv = c
put(scr, "screen", mat("Screen", "#0d2a2c", 0.3, glow=0.6), smooth=False)
pivots = {}
for k, sym in enumerate("123456789*0#"):
    u, v = 0.5 + (k % 3) * 0.34, 0.9 - (k // 3) * 0.21
    part = "key" + {"*": "s", "#": "h"}.get(sym, sym)
    box(part, (0.3, 0.05, 0.17), onto(u, v, 0.02), mat("Key", "#49565d", 0.4, 0.5), 0.02, 3, lean)
    text(part, sym, 0.11, onto(u, v, 0.047), ivory, (math.pi / 2 - tilt, 0, 0), 0.002, "sans")
    pivots[part] = onto(u, v, 0.02)
parents = {}
for i, (x, z) in enumerate(cells):
    n = i + 1; d = f"door{n}"; y = -D / 2 - 0.03
    box(d, (W - 0.02, 0.07, H - 0.02), (x, y, z), slate, 0.018, 3)
    box(d, (W - 0.12, 0.02, H - 0.12), (x, y - 0.037, z), dark, 0.008)
    box(d, (W - 0.17, 0.022, H - 0.17), (x, y - 0.043, z), slate, 0.008)
    box(d, (W - 0.22, 0.02, 0.15), (x, y - 0.052, z + 0.47), dark, 0.006)
    text(d, "HEXALOCK", 0.07, (x, y - 0.063, z + 0.47), ivory, depth=0.002, font="sans", space=1.15)
    text(d, f"0{n}", 0.42, (x - 0.06, y - 0.056, z + 0.06), ivory, depth=0.004, font="sans")
    box(d, (0.035, 0.05, 0.4), (x + 0.36, y - 0.085, z + 0.06), steel, 0.015, 3)
    box(d, (W - 0.22, 0.02, 0.15), (x, y - 0.052, z - 0.47), dark, 0.006)
    for dz in (-0.45, 0.45): cyl(d, 0.028, 0.16, (x - W / 2 + 0.005, y - 0.03, z + dz), copper, sides=20)
    pivots[d] = (x - W / 2 + 0.005, y - 0.03, z)
    box(f"led{n}", (0.6, 0.012, 0.035), (x, y - 0.066, z - 0.47), mat("LED", "#ffffff", 0.5, glow=1.0), 0.004)
    cyl(f"bolt{n}", 0.032, 0.16, (x + W / 2 - 0.05, y + 0.012, z), copper, (0, math.pi / 2, 0), 20, bevel=0.006)
    pivots[f"bolt{n}"] = (x + W / 2 - 0.05, y + 0.012, z)
    parents[f"led{n}"] = d; parents[f"bolt{n}"] = d
    p = f"parcel{n}"; w, h_, dd = [(0.62, 0.5, 0.5), (0.74, 0.36, 0.55), (0.5, 0.7, 0.45), (0.7, 0.55, 0.5), (0.56, 0.42, 0.55), (0.66, 0.6, 0.5)][i]
    pz = z - H / 2 + h_ / 2 + 0.002
    box(p, (w, dd, h_), (x, 0.02, pz), card, 0.012, 2, (0, 0, [0.12, -0.08, 0.05, -0.1, 0.14, -0.05][i]))
    box(p, (0.07, dd + 0.004, h_ + 0.004), (x, 0.02, pz), tape, 0.002, 1, (0, 0, [0.12, -0.08, 0.05, -0.1, 0.14, -0.05][i]))
    pivots[p] = (x, 0.02, pz - h_ / 2)
    lamp((x + 0.3, -0.2, z + H / 2 - 0.08), 2.2, "#ffe2bd", 0.06)
# Service lights: one tube over the cabinet, a teal one at the foot of the wall.
area((0, -1.9, 5.2), (0, 0.2, 1.8), 0.4, 420, "#eef6ff"); area((-3.2, 0.4, 0.5), (-1.5, 0.9, 1.6), 0.5, 46, "#59e0cc"); area((3.2, 0.4, 0.5), (1.5, 0.9, 1.6), 0.5, 46, "#59e0cc")
studio(1.0, "steel", power=0.62)
camera((-4.1, -11.0, 3.0), (0.0, 0, 2.02), 25)
doors = [f"door{i}" for i in range(1, 7)]; small = [f"led{i}" for i in range(1, 7)] + [f"bolt{i}" for i in range(1, 7)]
build("locker", pivots, parents, still=(1600, 1000), still_hide=[f"parcel{i}" for i in range(1, 7)],
      groups=[(None, doors + small + [f"parcel{i}" for i in range(1, 7)], None), ([f"parcel{i}" for i in range(1, 7)], doors + small, None), (doors + small, [], None)],
      own_uv=("screen",))
