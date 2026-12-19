"""The making table: the blue and white chess set modelled by hand (Terra's Gambit), and the mosque painting on its easel."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kit import *
start()
IMG = os.path.join(ROOT, "..", "src", "assets", "img")
def picture(name, file):
    # Blender reads WebP only through a converted copy kept beside the renders.
    out = f"{ROOT}/renders/{file}.png"
    if not os.path.exists(out): raise SystemExit(f"missing {out}")
    return mat(name, "#ffffff", 0.55, image=out, smudge=0)
mosque, forest = picture("Mosque", "art-mosque"), picture("Forest", "art-forest")
oak = mat("Oak", "#7d5233", 0.42, grain=0.14, scale=10, vary=0.35, stretch=(1, 9, 1)); beech = mat("Beech", "#b98c5c", 0.5, grain=0.1, scale=14, vary=0.2, stretch=(6, 6, 0.8)); linen = mat("Linen", "#d9cdb6", 0.95, grain=0.2, scale=120)
blue = mat("Clay blue", "#5f9cc8", 0.6, grain=0.3, scale=34, vary=0.16); white = mat("Clay white", "#e3e4e2", 0.62, grain=0.3, scale=34, vary=0.08); brass = mat("Brass", "#caa062", 0.3, 0.9)
dark = mat("Folded card", "#25272c", 0.55, grain=0.1, scale=60); glass = mat("Jar", "#7f9b9a", 0.15); hairs = mat("Bristle", "#4a3424", 0.8); tube_m = mat("Paint tube", "#cfd3d6", 0.28, 0.85)
PAINT = [mat(f"Paint {i}", c, 0.25) for i, c in enumerate(["#2c5fa8", "#e0a53a", "#b6403c", "#2f7d6a", "#efe9dc"])]
box("body", (6.6, 6.6, 0.1), (0, 0, -0.05), tiles(oak, (6.6, 0.55), 0.008, 0, 0.5, 0.1), 0.02)
def lathe(profile, at, m, sides=28, scale=1.0, part="body"):
    v = [(r * scale * math.cos(2 * math.pi * k / sides), r * scale * math.sin(2 * math.pi * k / sides), z * scale) for r, z in profile for k in range(sides)]
    f = [(a * sides + k, a * sides + (k + 1) % sides, (a + 1) * sides + (k + 1) % sides, (a + 1) * sides + k) for a in range(len(profile) - 1) for k in range(sides)]
    o = mesh(part, v, f); o.location = at; return put(o, part, m)
BASE = [(0.0, 0), (0.1, 0), (0.105, 0.025), (0.085, 0.05), (0.06, 0.075)]
def pawn(at, m): lathe(BASE + [(0.04, 0.13), (0.055, 0.15), (0.03, 0.165)], at, m); ball("body", 0.056, (at[0], at[1], at[2] + 0.205), m)
def rook(at, m):
    lathe(BASE + [(0.055, 0.2), (0.075, 0.215), (0.078, 0.27), (0.05, 0.27), (0.05, 0.25), (0, 0.25)], at, m)
    for k in range(5): a = k * math.tau / 5; box("body", (0.03, 0.04, 0.04), (at[0] + 0.062 * math.cos(a), at[1] + 0.062 * math.sin(a), at[2] + 0.28), m, 0.006, rot=(0, 0, a))
def bishop(at, m): lathe(BASE + [(0.038, 0.2), (0.06, 0.22), (0.035, 0.235), (0.055, 0.28), (0.03, 0.33), (0, 0.345)], at, m); ball("body", 0.016, (at[0], at[1], at[2] + 0.36), m)
def queen(at, m):
    lathe(BASE + [(0.042, 0.27), (0.07, 0.29), (0.04, 0.31), (0.08, 0.4), (0.04, 0.385), (0, 0.41)], at, m); ball("body", 0.02, (at[0], at[1], at[2] + 0.425), m)
    for k in range(8): a = k * math.tau / 8; ball("body", 0.014, (at[0] + 0.077 * math.cos(a), at[1] + 0.077 * math.sin(a), at[2] + 0.405), m, sub=2)
def king(at, m): lathe(BASE + [(0.045, 0.3), (0.075, 0.32), (0.042, 0.34), (0.07, 0.43), (0, 0.45)], at, m); box("body", (0.02, 0.02, 0.1), (at[0], at[1], at[2] + 0.5), m, 0.004); box("body", (0.065, 0.02, 0.02), (at[0], at[1], at[2] + 0.51), m, 0.004)
def knight(at, m, face):
    lathe(BASE + [(0.05, 0.09), (0, 0.1)], at, m)
    out = [(-0.06, 0.08), (0.055, 0.08), (0.06, 0.16), (0.03, 0.21), (0.1, 0.22), (0.11, 0.26), (0.05, 0.33), (0.02, 0.37), (-0.005, 0.335), (-0.06, 0.28), (-0.075, 0.18)]
    v = [(y * 1, s * 0.032, z) for s in (-1, 1) for y, z in out]; n = len(out); o = mesh("body", v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]); o.location = at; o.rotation_euler = (0, 0, face); put(o, "body", m, 0.014, 3)
# Board, turned on the table, a game under way.
S = 0.27; B = Matrix.Translation((-0.25, -0.75, 0)) @ Matrix.Rotation(0.5, 4, "Z"); ang = 0.5
def P(i, j, z=0.1): p = B @ Vector(((i - 3.5) * S, (j - 3.5) * S, z)); return (p.x, p.y, p.z)
box("body", (8 * S + 0.22, 8 * S + 0.22, 0.09), tuple(B @ Vector((0, 0, 0.045))), white, 0.02, 3, (0, 0, ang))
for i in range(8):
    for j in range(8): box("body", (S - 0.006, S - 0.006, 0.014), P(i, j, 0.094), blue if (i + j) % 2 else white, 0.003, 1, (0, 0, ang))
back = [rook, knight, bishop, queen, king, bishop, knight, rook]
for m, home, pawns, moved, f in ((white, 0, 1, {3: 3, 4: 3, 1: 2}, 1), (blue, 7, 6, {4: 4, 2: 4, 6: 5}, -1)):
    for i, kind in enumerate(back):
        at = (i, home)
        if kind is knight: at = {(1, 0): (2, 2), (6, 7): (5, 5)}.get(at, at); knight(P(*at), m, ang + f * math.pi / 2)
        else: kind(P(*at), m)
    for i in range(8): pawn(P(i, moved.get(i, pawns)), m)
# Easel with the painting.
def canvas(m, w, h, at, rot):
    M = Matrix.Translation(at) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[0], 4, "X")
    o = box("body", (w, 0.05, h), (0, 0.027, 0), linen, 0.004); o.matrix_world = M @ Matrix.Translation((0, 0.027, 0))
    q = mesh("body", [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)]); uv = q.data.uv_layers.new(name="src")
    for l, c in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = c
    put(q, "body", m, smooth=False); q.matrix_world = M @ Matrix.Translation((0, -0.002, 0))
ez = (-0.16, 0, 0.12); canvas(mosque, 2.2, 1.7, (0.15, 1.35, 1.36), ez)
M = Matrix.Translation((0.15, 1.35, 1.36)) @ Matrix.Rotation(ez[2], 4, "Z") @ Matrix.Rotation(ez[0], 4, "X")
def stick(a, b, r=0.035): tube("body", [tuple(M @ Vector(a)), tuple(M @ Vector(b))], r, beech, 8)
stick((-0.75, 0.1, -1.36), (-0.2, 0.1, 1.2)); stick((0.75, 0.1, -1.36), (0.2, 0.1, 1.2)); stick((0, 0.12, -0.6), (0, 0.12, 1.3)); stick((-0.95, 0.0, -0.9), (0.95, 0.0, -0.9), 0.05); tube("body", [tuple(M @ Vector((0, 0.14, 1.1))), (0.0, 2.6, 0.02)], 0.035, beech, 8)
canvas(forest, 0.95, 0.75, (-1.75, 0.95, 0.4), (-0.22, 0, 0.5))
# Brushes in a jar, tubes, a palette with the painting's own colours, and the folded form.
cyl("body", 0.15, 0.34, (1.55, 0.1, 0.17), glass, sides=40, bevel=0.015)
for k in range(8):
    a = k * 0.8; d = Vector((math.cos(a) * 0.2, math.sin(a) * 0.2, 1)).normalized(); p = Vector((1.55 + math.cos(a) * 0.05, 0.1 + math.sin(a) * 0.05, 0.3)); L = random.uniform(0.45, 0.66)
    tube("body", [p, p + d * L], 0.012, random.choice([beech, dark, oak]), 8); tube("body", [p + d * L, p + d * (L + 0.07)], 0.016, brass, 8); tube("body", [p + d * (L + 0.07), p + d * (L + 0.15)], 0.018, hairs, 8)
pal = cyl("body", 0.42, 0.025, (1.35, -0.85, 0.015), beech, sides=56, bevel=0.008); pal.scale = (1.25, 0.85, 1)
for k in range(5): a = 0.4 + k * 0.75; ball("body", 0.075, (1.35 + 0.36 * math.cos(a), -0.85 + 0.22 * math.sin(a), 0.035), PAINT[k], (1.2, 0.9, 0.4))
for k in range(3): x, y = 1.8 + 0.1 * k, -0.35 + 0.24 * k; cyl("body", 0.05, 0.34, (x, y, 0.055), tube_m, (0, math.pi / 2, 0.5 + k * 0.3), 20, 0.03)
P_ = [(-1.75, -0.35, 0), (-1.2, -0.55, 0), (-1.45, 0.1, 0), (-1.5, -0.25, 0.62), (-1.95, -0.05, 0.3), (-1.1, -0.1, 0.36)]
for t in ((0, 1, 3), (1, 5, 3), (2, 3, 5), (0, 3, 4), (2, 4, 3)): o = mesh("body", [P_[i] for i in t], [(0, 1, 2)]); put(o, "body", dark, smooth=False); s_ = o.modifiers.new("S", "SOLIDIFY"); s_.thickness = 0.018
area((-4, -3.5, 4.8), (0, 0.3, 0.7), 1.6, 760, "#ffd7a6"); area((4.5, 1, 3.6), (0, 0.5, 0.9), 2, 280, "#9fbcff"); area((0.5, -3.4, 3.4), (0.15, 1.35, 1.4), 1.2, 120, "#fff0dc", 90)
b = bpy.context.scene.world.node_tree.nodes["Background"]; b.inputs[0].default_value = rgb("#1b2136"); b.inputs[1].default_value = 0.45
camera((0.3, -8, 3.0), (0, 0.2, 0.85), 30)
build("atelier", still=(1200, 900))
