"""StudyBuddy: an evening at a desk. z = sin x cos y stands up from an open notebook, beside a timer, a small tree and books."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kit import *
start()
wood = mat("Desk", "#5b3d29", 0.34, grain=0.12, scale=7, vary=0.16, stretch=(0.7, 9, 1))
paper = mat("Paper", "#f7f1e2", 0.88, grain=0.05, scale=150); cover = mat("Cover", "#2b3658", 0.6, grain=0.1, scale=120)
brass = mat("Brass", "#d9bd8a", 0.3, 1.0); ink = mat("Ink", "#3a4668", 0.7); ivory = mat("Ivory", "#f3ecdd", 0.45)
ground(wood, (7.6, 5.2), (0.3, 0.3), 0.3, 0.1)
Z = 0.1
# The notebook: a cover and two gently arched stacks of pages.
NW, ND = 1.5, 2.0; oy = -0.1
box("body", (NW * 2 + 0.16, ND + 0.14, 0.03), (0, oy, Z + 0.015), cover, 0.01)
def arch(x): t = abs(x) / NW; return Z + 0.05 + 0.1 * math.sin(min(1, t * 1.15) * math.pi * 0.86) ** 0.8 * (1 - 0.35 * t)
for side in (-1, 1):
    m = 20; v = []
    for j in (0, 1):
        for i in range(m + 1):
            x = side * NW * i / m; v.append((x, oy + (j - 0.5) * ND, arch(x)))
    f = [(i, i + 1, m + 2 + i, m + 1 + i) if side > 0 else (i, m + 1 + i, m + 2 + i, i + 1) for i in range(m)]
    o = put(mesh("body", v, f), "body", paper); s_ = o.modifiers.new("Solidify", "SOLIDIFY"); s_.thickness = 0.07; s_.offset = -1
# Right-hand page: a small plot and the formula. Left-hand page: lines of notes.
for k in range(9): 
    y = oy + 0.72 - k * 0.17; w = [1.05, 0.9, 1.1, 0.6, 1.0, 1.08, 0.75, 1.0, 0.45][k]
    tube("body", [(-1.28 + w * i / 8, y, arch(-1.28 + w * i / 8) + 0.004) for i in range(9)], 0.006, ink, 5)
# The surface.
cx, cy, cz = 0.0, oy, Z + 1.12; n = 56; S = 1.12; A = 0.4; K = 2.65
zf = lambda x, y: A * math.sin(x * K) * math.cos(y * K)
v = [(cx - S + 2 * S * i / n, cy - S + 2 * S * j / n, cz + zf(-S + 2 * S * i / n, -S + 2 * S * j / n)) for j in range(n + 1) for i in range(n + 1)]
o = mesh("surface", v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)])
cer = mat("Glaze", "#8f86e8", 0.22); nt, lk = cer.node_tree.nodes, cer.node_tree.links
g = nt.new("ShaderNodeNewGeometry"); sx = nt.new("ShaderNodeSeparateXYZ"); rr = nt.new("ShaderNodeMapRange"); cr = nt.new("ShaderNodeValToRGB")
rr.inputs["From Min"].default_value = cz - A; rr.inputs["From Max"].default_value = cz + A
cr.color_ramp.elements[0].color = rgb("#263a6b"); cr.color_ramp.elements[1].color = rgb("#d8a24c"); e = cr.color_ramp.elements.new(0.5); e.color = rgb("#f1e4c9")
lk.new(g.outputs["Position"], sx.inputs[0]); lk.new(sx.outputs["Z"], rr.inputs["Value"]); lk.new(rr.outputs["Result"], cr.inputs[0]); lk.new(cr.outputs[0], nt["Principled BSDF"].inputs["Base Color"])
put(o, "surface", cer); s_ = o.modifiers.new("Solidify", "SOLIDIFY"); s_.thickness = 0.045
for k in range(9):
    c = -S + 2 * S * k / 8
    tube("surface", [(cx - S + 2 * S * i / 48, cy + c, cz + zf(-S + 2 * S * i / 48, c) + 0.004) for i in range(49)], 0.008, ivory, 5)
    tube("surface", [(cx + c, cy - S + 2 * S * i / 48, cz + zf(c, -S + 2 * S * i / 48) + 0.004) for i in range(49)], 0.008, ivory, 5)
for d in ((1, 0, 0), (0, 1, 0), (0, 0, 1)):
    o0 = Vector((cx - S - 0.1, cy - S - 0.1, Z + 0.3)); L = 2.5 if d[2] == 0 else 1.6; e1 = o0 + Vector(d) * L
    tube("surface", [tuple(o0), tuple(e1)], 0.018, brass, 10)
    cyl("surface", 0.05, 0.14, tuple(o0 + Vector(d) * (L + 0.05)), brass, Vector(d).to_track_quat("Z", "Y").to_euler(), 20, r2=0.002)
ball("surface", 0.045, (cx - S - 0.1, cy - S - 0.1, Z + 0.3), brass)
# An hourglass for the session, a young tree for the habits, books for the library, a pencil.
glass = mat("Sand glass", "#cfe3e6", 0.1); sand = mat("Sand", "#dcb67c", 0.8)
hx, hy = 1.98, 0.35
for z in (Z + 0.03, Z + 0.75): cyl("body", 0.22, 0.05, (hx, hy, z), brass, sides=40, bevel=0.012)
for a in range(3): t = a / 3 * math.tau + 0.4; cyl("body", 0.014, 0.7, (hx + 0.18 * math.cos(t), hy + 0.18 * math.sin(t), Z + 0.39), brass, sides=10)
cyl("body", 0.16, 0.32, (hx, hy, Z + 0.22), glass, sides=32, r2=0.02); cyl("body", 0.02, 0.32, (hx, hy, Z + 0.54), glass, sides=32, r2=0.16)
cyl("body", 0.165, 0.16, (hx, hy, Z + 0.135), sand, sides=32, r2=0.09)
tx, ty = -1.95, 0.75; leaf = mat("Leaf", "#66795a", 0.8, grain=0.4, scale=30); leaf2 = mat("Leaf light", "#93a27a", 0.8, grain=0.4, scale=30)
cyl("body", 0.17, 0.3, (tx, ty, Z + 0.15), mat("Pot", "#b98767", 0.7, grain=0.08), sides=40, r2=0.23, bevel=0.012); cyl("body", 0.2, 0.02, (tx, ty, Z + 0.295), mat("Soil", "#3a2a20", 0.95), sides=32)
tube("body", [(tx, ty, Z + 0.28), (tx + 0.02, ty, Z + 0.55), (tx - 0.02, ty, Z + 0.8)], 0.025, mat("Bark", "#6f4d35", 0.9), 8)
foliage("body", (tx, ty, Z + 0.92), (0.36, 0.36, 0.38), leaf2, 520, 0.1, leaf)
for k, (c, w, r) in enumerate((("#2f3d60", 0.95, 0.15), ("#b98d4e", 0.86, -0.1), ("#7d6a58", 0.8, 0.22))):
    z = Z + 0.07 + k * 0.14
    box("body", (w, 0.62, 0.13), (1.45, 1.5, z), mat("Book" + c, c, 0.6), 0.012, 2, (0, 0, r)); box("body", (w - 0.03, 0.6, 0.095), (1.45, 1.485, z), paper, 0.002, 1, (0, 0, r))
cyl("body", 0.03, 1.0, (1.75, -0.95, Z + 0.04), mat("Pencil", "#e0a545", 0.5), (math.pi / 2, 0, 0.5), 6)
# Squared paper with the same curve worked by hand, a brass set square and a rule.
sq = Matrix.Translation((3.15, -0.75, Z)) @ Matrix.Rotation(-0.24, 4, "Z"); faint = mat("Ruled", "#9fb0c9", 0.9)
for dx, a in ((0.1, 0.09), (0, 0)):
    q = box("body", (1.7, 2.2, 0.006), (0, 0, 0), paper, 0, 1); q.matrix_world = sq @ Matrix.Translation((dx, dx, 0.004 + (0 if dx else 0.007))) @ Matrix.Rotation(a, 4, "Z")
for k in range(13): q = box("body", (0.006, 2.06, 0.001), (0, 0, 0), faint, 0, 1); q.matrix_world = sq @ Matrix.Translation((-0.78 + k * 0.13, 0, 0.0152))
for k in range(17): q = box("body", (1.56, 0.006, 0.001), (0, 0, 0), faint, 0, 1); q.matrix_world = sq @ Matrix.Translation((0, -1.03 + k * 0.1288, 0.0152))
tube("body", [tuple(sq @ Vector((-0.74 + 1.48 * k / 40, 0.1 + 0.5 * math.sin(k / 40 * 7.4), 0.018))) for k in range(41)], 0.012, ink, 6)
tri = [(-0.2, -1.5), (1.05, -1.5), (-0.2, -0.55)]; inn = [(0.02, -1.36), (0.62, -1.36), (0.02, -0.9)]
v = [sq @ Vector((x, y, z)) for z in (0.02, 0.045) for x, y in tri + inn]
f = []
for k in range(3): j = (k + 1) % 3; f += [(6 + k, 6 + j, 9 + j, 9 + k), (k, j, 6 + j, 6 + k), (3 + j, 3 + k, 9 + k, 9 + j), (j, k, 3 + k, 3 + j)]
put(mesh("body", v, f), "body", brass, 0.006, 2)
q = box("body", (0.16, 2.6, 0.02), (-3.05, -0.55, Z + 0.011), brass, 0.005, 2, (0, 0, 0.32))
box("body", (1.25, 1.6, 0.11), (-3.55, 0.75, Z + 0.056), mat("Portfolio", "#8d7a5f", 0.7, grain=0.1, scale=100), 0.02, 3, (0, 0, -0.2)); box("body", (1.2, 1.55, 0.03), (-3.52, 0.76, Z + 0.126), paper, 0.004, 1, (0, 0, -0.16))
# The light in the room: a brass reading lamp behind the book, and the moon through the window.
lx, ly = -2.75, 1.9; shade = mat("Shade", "#1f5a4c", 0.16)
cyl("body", 0.34, 0.07, (lx, ly, Z + 0.035), brass, sides=56, bevel=0.02); tube("body", [(lx, ly, Z + 0.05), (lx, ly, Z + 1.25), (lx + 0.08, ly, Z + 1.55), (lx + 0.32, ly - 0.05, Z + 1.72)], 0.032, brass, 12)
cyl("body", 0.46, 0.34, (lx + 0.38, ly - 0.06, Z + 1.6), shade, (0, 0.16, 0), 56, r2=0.17); cyl("body", 0.4, 0.012, (lx + 0.35, ly - 0.06, Z + 1.425), mat("Bulb", "#ffd79a", 0.5, glow=5.0), (0, 0.16, 0), 48); ball("body", 0.05, (lx + 0.42, ly - 0.06, Z + 1.8), brass)
area((lx + 0.5, ly - 0.1, Z + 1.38), (0.2, -0.5, 0), 0.6, 120, "#ffc988"); lamp((lx + 0.36, ly - 0.3, Z + 1.25), 34, "#ffc988", 0.12)
studio(1.0, "lamplight", power=0.36); window((-6.4, 3.4, 5.6), (0.6, -0.4, 0.2), 0.7, "#9dbcff", (3, 3), (5.4, 3.9))
camera((-2.9, -9.8, 4.35), (0.25, 0, 0.86), 25.5)
build("study", {"surface": (cx, cy, cz)}, still=(1600, 1000), groups=[(None, ["surface"], None), (["surface"], [], None)])
