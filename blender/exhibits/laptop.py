"""Relevia: the model runs on the reader's own laptop. Words rise through its layers and come back as a reply."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kit import *
start()
alu = mat("Aluminium", "#9aa3b5", 0.32, 0.75); keym = mat("Keys", "#1c2233", 0.6); bez = mat("Bezel", "#0f1424", 0.4)
teal = mat("Teal", "#8fe6d3", 0.4); iv = mat("Ivory", "#f3efe4", 0.5); brass = mat("Brass", "#d7a763", 0.3, 0.9); desk = mat("Desk", "#75513a", 0.5, grain=0.1, scale=12, vary=0.3, stretch=(8, 1, 1))
plinth(2.75)
cyl("body", 2.55, 0.08, (0, 0, 0.04), desk, sides=96, bevel=0.02)
Z = 0.08; W, D = 3.1, 2.05
box("body", (W, D, 0.11), (0, -0.35, Z + 0.075), alu, 0.045, 4); box("body", (W - 0.36, 0.86, 0.012), (0, 0.05, Z + 0.13), bez, 0.004); box("body", (1.0, 0.62, 0.008), (0, -0.95, Z + 0.132), mat("Pad", "#848da1", 0.35, 0.6), 0.004)
for r in range(5):
    cols = 13 if r < 4 else 7; ww = (W - 0.44) / 13
    for c in range(cols):
        w = ww; x = -(W - 0.44) / 2 + ww * (c + 0.5)
        if r == 4: w, x = [(ww, -5.95), (ww, -4.95), (ww, -3.95), (ww * 5.4, -0.75), (ww, 2.45), (ww, 3.45), (ww * 2, 4.98)][c]; x *= ww
        box("body", (w - 0.024, 0.14, 0.022), (x, 0.4 - r * 0.163, Z + 0.143), keym, 0.008, 2)
# Screen, leaning back, showing the real Relevia home page.
a = -0.3; hy, hz = 0.68, Z + 0.13
M = Matrix.Translation((0, hy, hz)) @ Matrix.Rotation(a, 4, "X")
def on(o): o.matrix_world = M @ Matrix.Translation(o.location); return o
on(box("body", (W, 0.06, 2.02), (0, 0.03, 1.03), alu, 0.03, 4)); on(box("body", (W - 0.06, 0.012, 1.96), (0, -0.004, 1.03), bez, 0.006))
o = mesh("body", [(-1.45, -0.013, 0.13), (1.45, -0.013, 0.13), (1.45, -0.013, 1.9425), (-1.45, -0.013, 1.9425)], [(0, 1, 2, 3)])
uv = o.data.uv_layers.new(name="src")
for l, c in zip(uv.data, [(0, 0), (1, 0), (1, 1), (0, 1)]): l.uv = c
shot = os.path.join(ROOT, "renders", "relevia-home.png"); put(o, "body", mat("App", "#ffffff", 0.4, glow=0.75, image=shot), smooth=False); on(o)
cyl("body", 0.035, W - 0.5, (0, hy, hz - 0.01), bez, (0, math.pi / 2, 0), 24)
# Five layers of the model float above the keyboard: seven tokens across, joined to the layer above.
L = 5; T = 7; base = Z + 0.5; gap = 0.36
def node(l, t): return (-0.96 + t * 0.32, -0.42 + 0.06 * math.sin(l * 1.3 + t), base + l * gap)
for l in range(L):
    p = f"layer{l}"; c = ["#7cc7f2", "#86d8e0", "#8fe6d3", "#c9b8f2", "#f0b6cf"][l]
    for t in range(T): ball(p, 0.062, node(l, t), mat("N" + c, c, 0.3, glow=0.35), sub=3)
    if l:
        for t in range(T):
            for s in (t, (t * 3 + l) % T, (t + 2 * l) % T):
                tube(p, [node(l - 1, s), node(l, t)], 0.0055, mat("Link" + c, c, 0.5, glow=0.12), 4)
    for y in (-0.62, -0.2): tube(p, [(-1.1, y, node(l, 0)[2]), (1.1, y, node(l, 0)[2])], 0.007, brass, 8)
    for x in (-1.1, 1.1): tube(p, [(x, -0.62, node(l, 0)[2]), (x, -0.2, node(l, 0)[2])], 0.007, brass, 8)
# A cup, a notebook and a pencil, because this happens at a desk.
cyl("body", 0.19, 0.34, (2.02, -0.55, Z + 0.17), iv, sides=48, bevel=0.015); cyl("body", 0.165, 0.01, (2.02, -0.55, Z + 0.336), mat("Tea", "#8a4b24", 0.15), sides=48)
tube("body", [(2.19, -0.6, Z + 0.26), (2.31, -0.63, Z + 0.24), (2.31, -0.63, Z + 0.12), (2.19, -0.6, Z + 0.09)], 0.02, iv, 12)
box("body", (0.62, 0.86, 0.05), (-2.02, -0.55, Z + 0.025), mat("Notebook", "#31507c", 0.7, grain=0.08, scale=90), 0.012, 2, (0, 0, 0.2)); box("body", (0.6, 0.84, 0.035), (-2.018, -0.552, Z + 0.027), iv, 0.002, 1, (0, 0, 0.2)); cyl("body", 0.018, 0.7, (-1.98, -0.5, Z + 0.068), mat("Pencil", "#e0a545", 0.5), (math.pi / 2, 0, 0.7), 6)
studio(1.0); lamp((0, -0.4, base + 0.6), 10, "#b9e8ff", 0.4)
camera((-3.2, -8.9, 4.5), (0, -0.05, 1.12), 27)
LS = [f"layer{i}" for i in range(L)]
build("laptop", {f"layer{i}": (0, -0.41, base + i * gap) for i in range(L)}, groups=[(None, LS, None), (LS, [], None)])
