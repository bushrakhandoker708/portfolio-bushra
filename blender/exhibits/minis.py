"""The seven objects suspended inside the labelled bubbles. Each fits a sphere of radius 0.62 and shares one atlas."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kit import *
start()
import numpy as np
brass = mat("Brass", "#d9a860", 0.3, 0.85); ivory = mat("Ivory", "#f4efe3", 0.55, grain=0.05, scale=60)
navy = mat("Navy", "#26345c", 0.5); STEP = 3.2
pivots, parents = {}, {}
here = [0.0]
def at(x, y, z): return (x + here[0], y, z)
def begin(k): here[0] = k * STEP
def ramp(a, b, t):
    A, B = [int(a[i:i + 2], 16) for i in (1, 3, 5)], [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(p + (q - p) * t):02x}" for p, q in zip(A, B))
def own(p, piv=(0, 0, 0)): pivots[p] = at(*piv)

# Research: a ridge of bell curves cut from card, above the interval and its estimate.
begin(0); P = "research"; own(P)
for k in range(11):
    t = k / 10; mu, s, h = -0.18 + 0.34 * t, 0.15 + 0.05 * math.sin(t * 5), 0.74 - 0.5 * abs(t - 0.32)
    n = 40; xs = [-0.5 + i / n for i in range(n + 1)]; top = [h * math.exp(-((x - mu) ** 2) / (2 * s * s)) + 0.018 for x in xs]
    yy = 0.36 - k * 0.06; th = 0.014; wide = math.sqrt(max(0.1, 1 - (yy / 0.62) ** 2)); xs = [x * wide * 1.1 for x in xs]
    v = [at(x, yy + d, -0.26 + z) for d in (0, th) for x, z in zip(xs, top)] + [at(x, yy + d, -0.26) for d in (0, th) for x in xs]
    N = n + 1; f = []
    for i in range(n):
        f += [(i, i + 1, 2 * N + i + 1, 2 * N + i)[::-1], (N + i, N + i + 1, 3 * N + i + 1, 3 * N + i), (i, i + 1, N + i + 1, N + i), (2 * N + i, 2 * N + i + 1, 3 * N + i + 1, 3 * N + i)[::-1]]
    put(mesh(P, v, f), P, mat(f"Card{k}", ramp("#eef3fb", "#3f74bd", t ** 0.8), 0.6), smooth=False)
tube(P, [at(-0.36, -0.36, -0.2), at(0.36, -0.36, -0.2)], 0.013, brass, 12)
for x in (-0.36, 0.36): box(P, (0.018, 0.03, 0.12), at(x, -0.36, -0.2), brass, 0.004)
ball("research-mark", 0.05, at(0.05, -0.36, -0.2), mat("Coral", "#ff8f6e", 0.3)); own("research-mark", (0.05, -0.36, -0.2))

# Machine learning: pins that rise into a handwritten digit, on a 14 x 14 board.
begin(1); P = "ml"; own(P)
pts = [(19.4, 6.2), (10.4, 6.8), (9.5, 13)] + [(13.1 + math.cos(-2.35 + i / 18 * 4.55) * 5.6, 16.9 + math.sin(-2.35 + i / 18 * 4.55) * 5) for i in range(19)]
def ink(x, y):
    best = 9
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        t = max(0, min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
        best = min(best, math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
    return max(0, min(1, 1.5 - best * 0.5))
G = 20; pitch = 0.05
pearl = [mat(f"Pearl{q}", ramp("#3f7f8c", "#f7fbff", q / 4), 0.28) for q in range(5)]
for j in range(G):
    for i in range(G):
        v = ink(4 + (i + 0.5) / G * 20, 2 + (j + 0.5) / G * 24)
        if v < 0.12: continue
        loose_ = (1 - v) * 0.16
        ball(P, 0.012 + 0.016 * v, at((i - G / 2 + 0.5) * pitch + random.uniform(-1, 1) * loose_ * 0.4, random.uniform(-1, 1) * (0.03 + loose_), (G / 2 - 0.5 - j) * pitch + random.uniform(-1, 1) * loose_ * 0.4), pearl[round(v * 4)], sub=2)
for q in range(120):
    a, u, rr = random.random() * math.tau, random.uniform(-1, 1), 0.6 * random.random() ** 0.4
    c = math.sqrt(1 - u * u); ball(P, random.uniform(0.004, 0.011), at(rr * c * math.cos(a), rr * c * math.sin(a), rr * u), pearl[q % 3], sub=1)

# Engineering: z = sin x cos y as a ceramic sheet with inlaid lines, on its three axes.
begin(2); P = "engineering"; own(P)
n = 36; S = 0.46; zf = lambda x, y: 0.17 * math.sin(x * 6.4) * math.cos(y * 6.4)
for part_m, off in ((None, 0),):
    v = [at(-S + 2 * S * i / n, -S + 2 * S * j / n, zf(-S + 2 * S * i / n, -S + 2 * S * j / n)) for j in range(n + 1) for i in range(n + 1)]
    o = mesh(P, v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)])
    cer = mat("Glaze", "#8f86e8", 0.25); nt, lk = cer.node_tree.nodes, cer.node_tree.links
    g = nt.new("ShaderNodeNewGeometry"); sx = nt.new("ShaderNodeSeparateXYZ"); rr = nt.new("ShaderNodeMapRange"); cr = nt.new("ShaderNodeValToRGB")
    rr.inputs["From Min"].default_value = -0.17; rr.inputs["From Max"].default_value = 0.17
    cr.color_ramp.elements[0].color = rgb("#3557b8"); cr.color_ramp.elements[1].color = rgb("#f7d9c4"); e = cr.color_ramp.elements.new(0.5); e.color = rgb("#a78ff0")
    lk.new(g.outputs["Position"], sx.inputs[0]); lk.new(sx.outputs["Z"], rr.inputs["Value"]); lk.new(rr.outputs["Result"], cr.inputs[0]); lk.new(cr.outputs[0], nt["Principled BSDF"].inputs["Base Color"])
    put(o, P, cer); s_ = o.modifiers.new("Solidify", "SOLIDIFY"); s_.thickness = 0.028
for k in range(7):
    c = -S + 2 * S * k / 6
    tube(P, [at(-S + 2 * S * i / 30, c, zf(-S + 2 * S * i / 30, c) + 0.004) for i in range(31)], 0.0055, ivory, 6)
    tube(P, [at(c, -S + 2 * S * i / 30, zf(c, -S + 2 * S * i / 30) + 0.004) for i in range(31)], 0.0055, ivory, 6)
for d in ((1, 0, 0), (0, 1, 0), (0, 0, 1)):
    o0 = Vector((-S - 0.06, -S - 0.06, -0.26)); L = 0.98 if d[2] == 0 else 0.6; e1 = o0 + Vector(d) * L
    tube(P, [at(*o0), at(*e1)], 0.011, brass, 10)
    q = Vector(d).to_track_quat("Z", "Y").to_euler(); cyl(P, 0.03, 0.08, at(*(o0 + Vector(d) * (L + 0.03))), brass, q, 20, r2=0.001)
ball(P, 0.026, at(-S - 0.06, -S - 0.06, -0.26), brass)

# Systems: the six-door locker in miniature. Door two opens.
begin(3); P = "systems"; own(P)
slate = mat("Slate", "#5d7180", 0.45, 0.2); dk = mat("Steel dark", "#23313b", 0.5, 0.3); ins = mat("In", "#8a98a0", 0.8); card = mat("Card", "#c98f5a", 0.85)
w, h, d = 0.3, 0.37, 0.3
box(P, (0.98, 0.02, 0.82), at(0, d / 2, 0.06), ins, 0)
for i in range(4): box(P, (0.028, d, 0.82), at((i - 1.5) * 0.318, 0, 0.06), slate, 0.005)
for j in range(3): box(P, (0.982, d, 0.028), at(0, 0, 0.06 + (j - 1) * 0.395), slate, 0.005)
box(P, (1.03, d + 0.05, 0.03), at(0, 0, 0.487), dk, 0.01, 3); box(P, (1.0, d + 0.03, 0.17), at(0, 0, -0.43), dk, 0.012, 3)
box(P, (1.0, 0.012, 0.012), at(0, -d / 2 - 0.02, 0.468), brass, 0.003)
box(P, (0.42, 0.02, 0.1), at(-0.2, -d / 2 - 0.02, -0.42), mat("Scr", "#7ff0d2", 0.4, glow=1.2), 0.008)
for a in range(3):
    for b in range(2): box(P, (0.055, 0.02, 0.035), at(0.17 + a * 0.085, -d / 2 - 0.02, -0.4 - b * 0.055), ivory, 0.006)
box(P, (0.17, 0.14, 0.15), at(0, 0, 0.06 + 0.1), card, 0.006, 2, (0, 0, 0.2))
for i in range(6):
    x, z = (i % 3 - 1) * 0.318, 0.06 + (0.1975 if i < 3 else -0.1975); pn = "systems-door" if i == 1 else P
    box(pn, (0.285, 0.022, 0.362), at(x, -d / 2 - 0.012, z), slate, 0.008, 3); box(pn, (0.235, 0.01, 0.31), at(x, -d / 2 - 0.024, z), mat("Door face", "#75899a", 0.4, 0.2), 0.004)
    text(pn, str(i + 1), 0.16, at(x - 0.01, -d / 2 - 0.031, z + 0.01), ivory, depth=0.003, font="sans")
    box(pn, (0.011, 0.016, 0.12), at(x + 0.1, -d / 2 - 0.036, z), brass, 0.004); box(pn, (0.12, 0.006, 0.014), at(x, -d / 2 - 0.03, z - 0.125), mat("Led", "#8ff5d8", 0.5, glow=2), 0.001)
lamp(at(0.06, -0.05, 0.4), 0.5, "#ffe0b0", 0.02); own("systems-door", (-0.143, -d / 2 - 0.012, 0.2575)); parents["systems-door"] = P

# Art: a folded-paper form on a small stand with a loaded brush.
begin(4); P = "creative"; own(P)
ring = 14; R_ = [0.06, 0.27, 0.43, 0.36, 0.12]; Zs = [0.46, 0.3, 0.04, -0.2, -0.36]
pal = ["#f7f1e6", "#eaa7b8", "#f7f1e6", "#8f7fd6", "#f2c58f"]
def pt(i, k): a = (i + (k % 2) * 0.5) / ring * math.tau; b = 0.045 if i % 2 else -0.03; return at(math.cos(a) * (R_[k] + b), math.sin(a) * (R_[k] + b), Zs[k] + b * 0.8)
for k in range(4):
    for i in range(ring):
        a, b, c, e = pt(i, k), pt(i + 1, k), pt(i, k + 1), pt(i + 1, k + 1)
        for tri, cc in (((a, c, b), (i + k) % 5), ((b, c, e), (i + k + 2) % 5)):
            o = mesh(P, list(tri), [(0, 1, 2)]); put(o, P, mat(f"Fold{cc}", pal[cc], 0.8), smooth=False); s_ = o.modifiers.new("S", "SOLIDIFY"); s_.thickness = 0.008
        for p0, p1 in ((a, c), (b, c)): tube(P, [p0, p1], 0.0035, brass, 4)
tube(P, [at(0.1, -0.5, -0.42), at(0.42, -0.36, 0.18)], 0.015, mat("Handle", "#27324f", 0.3), 12)
cyl(P, 0.02, 0.09, at(0.435, -0.353, 0.21), brass, (Vector((0.32, 0.14, 0.6))).to_track_quat("Z", "Y").to_euler(), 16)
ball(P, 0.032, at(0.46, -0.342, 0.262), mat("Paint", "#e0526d", 0.25), (0.8, 0.8, 1.7))

# Journey: a brass orrery. Three rings turn at their own rates.
begin(5); P = "journey"; own(P)
ball(P, 0.115, at(0, 0, 0), mat("Sun", "#ffca85", 0.4, glow=1.6), sub=4)
for a in range(2): tube(P, [at(0.13 * math.cos(t / 40 * math.tau), 0.13 * math.sin(t / 40 * math.tau) * (1 - a), 0.13 * math.sin(t / 40 * math.tau) * a) for t in range(41)], 0.006, brass, 8)
cyl(P, 0.01, 1.1, at(0, 0, 0), brass, (0.35, 0, 0), 12); 
for s_ in (1, -1): ball(P, 0.026, at(0, -0.19 * s_ * 1.0, 0.517 * s_), brass)
for k, (r_, c, pr, moons) in enumerate(((0.26, "#83cfff", 0.05, 0), (0.39, "#ee9fb9", 0.066, 1), (0.53, "#78dcc0", 0.058, 2))):
    q = f"journey-ring{k + 1}"; own(q)
    for dr, th in ((0, 0.011), (0.022, 0.005)): tube(q, [at((r_ + dr) * math.cos(t / 72 * math.tau), (r_ + dr) * math.sin(t / 72 * math.tau), 0) for t in range(73)], th, brass, 8)
    for t in range(24): a = t / 24 * math.tau; box(q, (0.018, 0.004, 0.012), at((r_ + 0.011) * math.cos(a), (r_ + 0.011) * math.sin(a), 0), ivory, 0, 1, (0, 0, a))
    a = k * 2.1 + 0.4; pos = (r_ * math.cos(a), r_ * math.sin(a), 0); ball(q, pr, at(*pos), mat(f"Planet{k}", c, 0.45, vary=0.3, scale=18), sub=4)
    for m in range(moons): b = a + (m + 1) * 2.0; ball(q, 0.022, at(r_ * math.cos(b), r_ * math.sin(b), 0), ivory)

# Product: a small shop front with an awning, and the parcels it sends out.
begin(6); P = "product"; own(P)
green = mat("Shop green", "#1f5a41", 0.55); cream = mat("Cream", "#f3e6cf", 0.8); gold = mat("Gold", "#e2ad5a", 0.3, 0.8)
box(P, (0.92, 0.42, 0.05), at(0, 0.02, -0.4), mat("Stone", "#cfc6b6", 0.8), 0.012, 3)
box(P, (0.84, 0.02, 0.74), at(0, 0.2, 0), cream, 0.004)
for x in (-0.41, 0.41): box(P, (0.03, 0.34, 0.74), at(x, 0.04, 0), green, 0.006)
box(P, (0.9, 0.4, 0.04), at(0, 0.03, 0.39), green, 0.01, 3); box(P, (0.86, 0.03, 0.14), at(0, -0.14, 0.3), green, 0.008)
text(P, "BUSHAL", 0.1, at(0, -0.158, 0.297), gold, depth=0.005, font="serif", space=1.15)
for k in range(8):
    x = -0.385 + k * 0.11; m_ = cream if k % 2 else mat("Stripe", "#c9804f", 0.8)
    v = [at(x - 0.055, -0.14, 0.225), at(x + 0.055, -0.14, 0.225), at(x + 0.055, -0.36, 0.125), at(x - 0.055, -0.36, 0.125), at(x + 0.04, -0.365, 0.07), at(x - 0.04, -0.365, 0.07)]
    o = mesh(P, v, [(0, 3, 2, 1), (3, 5, 4, 2)]); put(o, P, m_, smooth=False); s_ = o.modifiers.new("S", "SOLIDIFY"); s_.thickness = 0.01
for j, z in enumerate((-0.12, 0.08)):
    box(P, (0.8, 0.16, 0.018), at(0, 0.11, z), mat("Wood", "#8a5a35", 0.6, vary=0.2), 0.003)
    for k in range(6): hh = 0.07 + 0.05 * ((k * 3 + j) % 3) / 2; box(P, (0.085, 0.1, hh), at(-0.32 + k * 0.128, 0.1, z + 0.01 + hh / 2), mat(f"Good{(k + j) % 5}", ["#c9804f", "#d9b36a", "#547d68", "#a8485a", "#eadfca"][(k + j) % 5], 0.8), 0.006)
for x, y, s, r_, c in ((-0.2, -0.24, 0.2, 0.2, "#c98f5a"), (0.03, -0.28, 0.15, -0.3, "#e0b47c")):
    box(P, (s, s, s * 0.8), at(x, y, -0.375 + s * 0.4), mat("Box" + c, c, 0.85), 0.006, 2, (0, 0, r_)); box(P, (0.025, s + 0.004, s * 0.8 + 0.004), at(x, y, -0.375 + s * 0.4), gold, 0.001, 1, (0, 0, r_)); 
q = "product-gift"; box(q, (0.2, 0.2, 0.17), at(0.28, -0.22, -0.285), mat("Gift", "#1f6a4c", 0.6), 0.008, 3, (0, 0, 0.25)); box(q, (0.21, 0.21, 0.035), at(0.28, -0.22, -0.205), mat("Gift", "#1f6a4c"), 0.006, 2, (0, 0, 0.25))
for rz in (0.25, 0.25 + math.pi / 2): box(q, (0.03, 0.216, 0.21), at(0.28, -0.22, -0.287), gold, 0.002, 1, (0, 0, rz))
for s_ in (1, -1): tube(q, [at(0.28, -0.22, -0.18), at(0.28 + s_ * 0.05, -0.22, -0.13), at(0.28 + s_ * 0.085, -0.22, -0.15), at(0.28 + s_ * 0.05, -0.22, -0.175), at(0.28, -0.22, -0.18)], 0.009, gold, 6)
own(q, (0.28, -0.22, -0.375)); parents[q] = P
lamp(at(0, -0.02, 0.2), 1.0, "#ffd9a0", 0.05)

for at_, e, c in (((-5, -4, 6), 4.6, "#fff0de"), ((6, -4, 1), 0.8, "#9dbcff"), ((2, 6, 3), 3.0, "#cfd8ff"), ((0, -3, -5), 0.45, "#6f93ff")):
    l = bpy.data.lights.new("Sun", "SUN"); l.energy = e; l.angle = 0.35; l.color = rgb(c)[:3]; o = bpy.data.objects.new("Sun", l); bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = (-Vector(at_)).to_track_quat("-Z", "Y").to_euler()
bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 1.7
camera((9.6, -46, 9), (9.6, 0, 0), 4.2)
build("minis", pivots, parents, still=(2400, 360), size=2048, groups=[(None, ["systems-door", "research-mark", "journey-ring1", "journey-ring2", "journey-ring3"], None), (["systems-door", "research-mark", "journey-ring1", "journey-ring2", "journey-ring3"], [], None)])
