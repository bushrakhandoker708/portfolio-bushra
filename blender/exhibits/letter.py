"""WayLetter: an envelope on a small relief map. The seal breaks, the flap lifts, the letter slides out and unfolds."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kit import *
start()
kraft = mat("Envelope", "#d8a8a0", 0.8, grain=0.1, scale=140, vary=0.04)
liner = mat("Liner", "#2c3c66", 0.8, grain=0.06, scale=100)
sheet = mat("Paper", "#fbf6ea", 0.9, grain=0.05, scale=180)
ink = mat("Pen ink", "#27324f", 0.7)
wax = mat("Wax", "#6f1f30", 0.28, grain=0.1, scale=14)
land = mat("Land", "#e0cfac", 0.85, grain=0.08, scale=50)
block = mat("Blocks", "#f3e9d3", 0.85)
park = mat("Park", "#a9b491", 0.9, grain=0.4, scale=45)
water = mat("Water", "#41547f", 0.3)
copper = mat("Copper", "#c99a72", 0.32, 1.0)
pinm = mat("Pin", "#b4485a", 0.25)
tree = mat("Tree", "#7f8f6b", 0.9, grain=0.5, scale=30)
MW, MD = 5.0, 3.6
linen = tiles(mat("Table", "#4c3226", 0.4, grain=0.14, scale=9, vary=0.2, stretch=(0.8, 9, 1)), (3.2, 0.62), 0.004, 0.4, 0.5, 0.08); ground(linen, (7.4, 5.6), (0, 0.2), 0.3, -0.05)
box("body", (MW + 0.3, MD + 0.3, 0.05), (0, 0, -0.025), mat("Map paper", "#efe2c8", 0.9, grain=0.06, scale=120), 0.008)
box("body", (MW, MD, 0.06), (0, 0, 0.03), land, 0.015)
# City blocks on a right-angled street grid, with a river and a park.
xs = [-2.4, -1.75, -1.1, -0.45, 0.3, 1.0, 1.7, 2.4]; ys = [-1.7, -1.05, -0.35, 0.35, 1.0, 1.7]
for i in range(len(xs) - 1):
    for j in range(len(ys) - 1):
        w, d = xs[i + 1] - xs[i] - 0.14, ys[j + 1] - ys[j] - 0.14
        cx, cy = (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
        if i == 2: continue
        if (i, j) in ((4, 3), (5, 3)):
            box("body", (w + (0.14 if i == 4 else 0), d, 0.03), (cx, cy, 0.075), park, 0.01)
            for _ in range(9): ball("body", random.uniform(0.05, 0.085), (cx + random.uniform(-w, w) * 0.42, cy + random.uniform(-d, d) * 0.42, 0.14), tree, sub=2)
            continue
        box("body", (w, d, 0.03), (cx, cy, 0.075), block, 0.008)
        for _ in range(4):
            bw, bd, bh = random.uniform(0.12, 0.22), random.uniform(0.12, 0.22), random.uniform(0.05, 0.22)
            box("body", (bw, bd, bh), (cx + random.uniform(-1, 1) * (w - bw) / 2.2, cy + random.uniform(-1, 1) * (d - bd) / 2.2, 0.09 + bh / 2), block, 0.008)
box("body", (0.5, MD, 0.02), (-0.775, 0, 0.066), water, 0.004)
for y in (-1.05, 1.0): box("body", (0.66, 0.13, 0.03), (-0.775, y, 0.09), block, 0.01)
route = [(-2.1, -1.05), (-0.45, -1.05), (0.3, -1.05), (0.3, 0.35), (1.7, 0.35)]
tube("route", [(x, y, 0.11) for x, y in route], 0.022, copper, 12)
cyl("route", 0.07, 0.05, (-2.1, -1.05, 0.11), copper, sides=32, bevel=0.01)
px, py = 1.7, 0.35
cyl("pin", 0.15, 0.44, (px, py, 0.35), pinm, (math.pi, 0, 0), 40, r2=0.008)
ball("pin", 0.2, (px, py, 0.63), pinm); ball("pin", 0.085, (px, py - 0.145, 0.67), sheet)
# Envelope, floating above the map and leaning to the visitor.
EW, EH, Z = 2.5, 1.62, 1.5
lean = 0.62
R = Matrix.Translation((-0.5, -0.3, Z)) @ Matrix.Rotation(lean, 4, "X")
def flat(part, pts, z, material, thick=0.006, bevel=0):
    # Faces must look outwards, or the bake records the dark inside.
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])) < 0: pts = pts[::-1]
    n = len(pts); v = [R @ Vector((x, y, z)) for x, y in pts] + [R @ Vector((x, y, z + thick)) for x, y in pts]
    f = [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return put(mesh(part, v, f), part, material, bevel, smooth=False)
x, y = EW / 2, EH / 2
def rounded(w, h, r=0.05, n=5, cx=0, cy=0):
    out = []
    for sx, sy, a in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)):
        for k in range(n + 1):
            t = math.radians(a + 90 * k / n); out.append((cx + sx * (w / 2 - r) + r * math.cos(t), cy + sy * (h / 2 - r) + r * math.sin(t)))
    return out
flat("env", rounded(EW, EH), -0.012, kraft)
flat("env", rounded(EW - 0.05, EH - 0.05), -0.005, liner, 0.003)
flat("env", [(-x + 0.004, -y + 0.012), (-x + 0.004, y - 0.012), (-0.06, 0.02), (-0.06, -0.2)], 0.02, kraft, 0.006)
flat("env", [(x - 0.004, y - 0.012), (x - 0.004, -y + 0.012), (0.06, -0.2), (0.06, 0.02)], 0.02, kraft, 0.006)
flat("env", [(-x + 0.03, -y), (x - 0.03, -y), (0.12, 0.06), (0, 0.11), (-0.12, 0.06)], 0.028, kraft, 0.007)
flap = [(-x + 0.012, y), (-0.16, -0.12), (-0.06, -0.19), (0.06, -0.19), (0.16, -0.12), (x - 0.012, y)]
flat("flap", flap, 0.042, kraft, 0.006)
flat("lining", [(-x + 0.12, y - 0.005), (-0.12, -0.08), (0, -0.13), (0.12, -0.08), (x - 0.12, y - 0.005)], 0.038, liner, 0.003)
hinge = R @ Vector((0, y, 0.04))
seal_at = R @ Vector((0, -0.16, 0.075))
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=0.2, radius2=0.185, depth=0.05)
for v in bm.verts:
    a = math.atan2(v.co.y, v.co.x); k = 1 + 0.06 * math.sin(a * 3 + 1) + 0.04 * math.sin(a * 7)
    v.co.x *= k; v.co.y *= k
me = bpy.data.meshes.new("seal"); bm.to_mesh(me); bm.free()
so = bpy.data.objects.new("seal", me); so.matrix_world = Matrix.Translation(seal_at) @ Matrix.Rotation(lean, 4, "X"); put(so, "seal", wax, 0.014, 3)
bm = bmesh.new(); me = bpy.data.meshes.new("ring")
ring = []
for k in range(48):
    a = k / 48 * math.tau; ring.append(tuple(R @ Vector((0.135 * math.cos(a), -0.16 + 0.135 * math.sin(a), 0.102))))
tube("seal", ring + ring[:1], 0.009, wax, 8); bm.free()
t = text("seal", "W", 0.17, (0, 0, 0), wax, (0, 0, 0), 0.008, "italic"); t.matrix_world = R @ Matrix.Translation((0, -0.165, 0.103))
# The letter: three panels. It is modelled unfolded and folded up by the browser.
LW, LH = 2.2, 1.28 * 1.0; P = LH / 1.0 * 0.92
lz = 0.008
flat("letter", rounded(LW, P, 0.012, 1), lz, sheet, 0.004)
flat("top", rounded(LW, P, 0.012, 1, cy=P), lz, sheet, 0.004)
flat("bottom", rounded(LW, P, 0.012, 1, cy=-P), lz, sheet, 0.004)
def line(part, words, yy, s=0.135, xx=-0.92):
    o = text(part, words, s, (0, 0, 0), ink, (0, 0, 0), 0.0008, "script", "LEFT"); o.matrix_world = R @ Matrix.Translation((xx, yy, lz + 0.0045))
for k, w in enumerate(["There is something on", "near you this evening."]): line("top", w, P + 0.2 - k * 0.3)
for k, w in enumerate(["It starts at seven.", "Leave at twenty-five", "past six."]): line("letter", w, 0.32 - k * 0.3)
line("bottom", "I will meet you there.", -P + 0.2); line("bottom", "W.", -P - 0.2, 0.2, 0.55)
# What lies about on a writing table: ink, a pen, a bundle of kept letters, stamps, a dried stem.
def placed(o, M): o.matrix_world = M @ Matrix.Translation(o.location) @ o.rotation_euler.to_matrix().to_4x4(); return o
T = -0.05; navy = mat("Bottle", "#1d2a4d", 0.08, smudge=0.04)
cyl("body", 0.3, 0.34, (3.25, 1.0, T + 0.17), navy, sides=8, bevel=0.03); cyl("body", 0.15, 0.1, (3.25, 1.0, T + 0.39), navy, sides=40); cyl("body", 0.18, 0.12, (3.25, 1.0, T + 0.48), copper, sides=40, bevel=0.015)
M = Matrix.Translation((3.2, -0.75, T + 0.055)) @ Matrix.Rotation(1.05, 4, "Z")
placed(cyl("body", 0.05, 1.7, (0, 0, 0), mat("Holder", "#3a2430", 0.3), (0, math.pi / 2, 0), 20, r2=0.028), M); placed(cyl("body", 0.052, 0.22, (-0.93, 0, 0), copper, (0, math.pi / 2, 0), 20), M); placed(cyl("body", 0.004, 0.26, (-1.16, 0, 0), copper, (0, math.pi / 2, 0), 12, r2=0.045), M)
for k in range(5):
    c_ = ["#e8d7bd", "#d8a8a0", "#f0e6d2", "#c9b79c", "#ead9c4"][k]; box("body", (1.5, 1.0, 0.05), (-3.6 + 0.02 * k, 0.9, T + 0.03 + k * 0.052), mat("Kept" + c_, c_, 0.85, grain=0.08, scale=120), 0.008, 1, (0, 0, 0.22 + 0.05 * ((k * 7) % 3 - 1)))
twine = mat("Twine", "#8a6a48", 0.95, grain=0.4, scale=200); K = Matrix.Translation((-3.56, 0.9, T)) @ Matrix.Rotation(0.22, 4, "Z")
placed(box("body", (1.54, 0.022, 0.29), (0, 0, 0.143), twine, 0.008, 2), K); placed(box("body", (0.022, 1.04, 0.29), (0, 0, 0.143), twine, 0.008, 2), K)
for s_ in (-1, 1): tube("body", [tuple(K @ Vector((s_ * a, b, 0.3 + c))) for a, b, c in ((0, 0, 0), (0.14, 0.09, 0.05), (0.25, 0.03, 0.02), (0.14, -0.05, 0.02), (0, 0, 0))], 0.012, twine, 8)
for x, y, r_, c_ in ((-3.35, -0.75, 0.2, "#b4485a"), (-3.0, -1.05, -0.3, "#41547f")): box("body", (0.36, 0.44, 0.006), (x, y, T + 0.004), sheet, 0, 1, (0, 0, r_)); box("body", (0.28, 0.35, 0.002), (x, y, T + 0.0085), mat("Stamp" + c_, c_, 0.8), 0, 1, (0, 0, r_))
stem = [(2.75 + 0.2 * k, 1.95 - 0.07 * k + 0.02 * k * k * 0.5, T + 0.05 + 0.01 * k) for k in range(8)]; tube("body", stem, 0.014, mat("Stem", "#8c8a5c", 0.9), 6)
for k in range(1, 8):
    for s_ in (-1, 1): ball("body", 0.055, (stem[k][0] + 0.05, stem[k][1] + s_ * 0.11, stem[k][2] + 0.03), mat("Petal", "#c98f92", 0.9, grain=0.3, scale=60), (1.5, 0.75, 0.55), 2)
# Written late: one candle beside the map, the moon through the window.
kx, ky = -3.15, 1.95; tallow = mat("Candle", "#efe0c4", 0.5); cyl("body", 0.36, 0.05, (kx, ky, T + 0.025), copper, sides=56, bevel=0.015); cyl("body", 0.17, 0.12, (kx, ky, T + 0.1), copper, sides=40, bevel=0.015)
cyl("body", 0.13, 0.78, (kx, ky, T + 0.5), tallow, sides=40, bevel=0.02); cyl("body", 0.006, 0.08, (kx, ky, T + 0.92), ink, sides=8); ball("body", 0.048, (kx, ky, T + 1.02), mat("Flame", "#ffc46a", 0.5, glow=14.0), (1, 1, 2.2), 3)
lamp((kx, ky - 0.12, T + 1.06), 95, "#ffbe78", 0.07); area((-4.6, -2.2, 4.4), (0, 0, 0.6), 1.6, 130, "#ffd0a0")
studio(1.0, "lamplight", power=0.34); window((-6.5, 2.4, 6.2), (0.3, 0.1, 0.1), 0.75, "#9dbcff", (2, 3), (4.6, 4.4))
camera((-1.7, -9.3, 6.3), (0.0, -0.1, 0.72), 27)
piv = {"flap": hinge, "lining": hinge, "seal": seal_at, "letter": R @ Vector((0, 0, lz)), "top": R @ Vector((0, P / 2, lz + 0.002)), "bottom": R @ Vector((0, -P / 2, lz + 0.002)), "env": R @ Vector((0, 0, 0)), "pin": (px, py, 0.13)}
def lifted(j):
    o = j["lining"]; m = o.matrix_world.copy()
    o.matrix_world = Matrix.Translation(hinge) @ Matrix.Rotation(-math.radians(165), 4, "X") @ Matrix.Translation(-Vector(hinge)) @ m
    return lambda: setattr(o, "matrix_world", m)
L = ["letter", "top", "bottom"]
build("letter", piv, {"lining": "flap", "seal": "flap", "flap": "env", "top": "letter", "bottom": "letter", "letter": "env"}, still=(1600, 1000), still_hide=L,
      groups=[(None, L, None), (["env"], L + ["flap", "lining", "seal"], None), (["lining"], L + ["flap", "seal"], lifted), (L, ["env", "flap", "lining", "seal"], None)])
