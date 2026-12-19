"""Bushal after closing time: a painted timber shopfront in a brick street, lit from inside. One wrapped parcel is the last of its kind."""
from kit import *
from mathutils import noise as nz
start(); random.seed(11)
green = mat("Shopfront paint", "#16302a", 0.34, grain=0.1, smudge=0.12, edge=0.007); deep = mat("Panel paint", "#10241f", 0.36, edge=0.006); gold = mat("Gilding", "#c79a52", 0.28, 1.0, smudge=0.1); iron = mat("Iron", "#24262a", 0.5, 0.85)
wood = mat("Teak shelf", "#6d4629", 0.48, stretch=(1, 8, 1)); floor = mat("Boards", "#6a4a30", 0.42, stretch=(8, 1, 1)); dark = mat("Walnut", "#3d2818", 0.42, stretch=(1, 1, 8)); plaster = mat("Plaster", "#b9a98c", 0.9, scale=30)
stone = mat("Stone", "#86807a", 0.62, scale=40, grain=0.1); card = mat("Card", "#a67c50", 0.85); clay = mat("Terracotta clay pot", "#8d5640", 0.82, kind="stone", scale=26); soil = mat("Soil", "#231a13", 0.95); leaf = mat("Olive leaf", "#59694a", 0.45); bark = mat("Bark", "#5b4b3c", 0.9, scale=22, grain=0.4)
bulb = mat("Bulb", "#ffc98a", 0.5, glow=22)
CLOTH = [mat(f"Fabric {i}", c, 0.95) for i, c in enumerate(["#6b2f27", "#26382f", "#a8824a", "#d4c8ae", "#4e5a46", "#7d4a36", "#b9a486", "#2c3550", "#8a7f72"])]
awn = [mat("Awning cream", "#c4b797", 0.9), mat("Awning green", "#1e342c", 0.9, kind="cloth")]

def masonry(m, size, gap, axes, depth, shift):
    """Courses cut into a stone material: joints are really lower, and every unit has its own tone."""
    n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]
    co = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); cb = n.new("ShaderNodeCombineXYZ"); l.new(co.outputs["Object"], sp.inputs[0])
    wob = n.new("ShaderNodeTexNoise"); wob.inputs["Scale"].default_value = 5; l.new(co.outputs["Object"], wob.inputs["Vector"])
    for i, a in enumerate(axes):
        q = n.new("ShaderNodeMath"); q.operation = "MULTIPLY_ADD"; q.inputs[1].default_value = 0.02; l.new(wob.outputs[0], q.inputs[0]); l.new(sp.outputs[a], q.inputs[2]); l.new(q.outputs[0], cb.inputs[i])
    t = n.new("ShaderNodeTexBrick"); t.inputs["Scale"].default_value = 1; t.inputs["Brick Width"].default_value, t.inputs["Row Height"].default_value = size; t.inputs["Mortar Size"].default_value = gap; t.inputs["Mortar Smooth"].default_value = 0.6
    t.inputs["Color1"].default_value = (1.25, 1.12, 1.05, 1); t.inputs["Color2"].default_value = (1 - shift, 1 - shift, 1 - shift * 0.8, 1); t.inputs["Mortar"].default_value = (0.5, 0.52, 0.55, 1); l.new(cb.outputs[0], t.inputs["Vector"])
    mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs["Factor"].default_value = 1; l.new(b.inputs["Base Color"].links[0].from_socket, mx.inputs[6]); l.new(t.outputs["Color"], mx.inputs[7]); l.new(mx.outputs[2], b.inputs["Base Color"])
    bp = n.new("ShaderNodeBump"); bp.invert = True; bp.inputs["Strength"].default_value = 1; bp.inputs["Distance"].default_value = depth; l.new(t.outputs["Fac"], bp.inputs["Height"]); l.new(b.inputs["Normal"].links[0].from_socket, bp.inputs["Normal"]); l.new(bp.outputs[0], b.inputs["Normal"]); return m
brick = masonry(mat("Brick", "#5a3a30", 0.85, scale=60, grain=0.2), (0.23, 0.078), 0.007, ("X", "Z"), 0.02, 0.5)
street = masonry(mat("Street", "#4c4a49", 0.3, scale=30, grain=0.1, smudge=0.22), (0.44, 0.24), 0.011, ("X", "Y"), 0.03, 0.35)
ground(street, (8.5, 5.5), (0, -1.0), 0.3, 0.03)
WY = -0.36
v, f = [], []
for x0, x1, z0, z1 in [(-8.2, -2.0, 0.03, 5.8), (2.0, 8.2, 0.03, 5.8), (-2.0, 2.0, 2.95, 5.8)]: i = len(v); v += [(x0, WY, z0), (x1, WY, z0), (x1, WY, z1), (x0, WY, z1)]; f.append((i, i + 1, i + 2, i + 3))
faded(put(mesh("wall", v, f), "wall", brick, smooth=False), (0, WY, 1.2), (8.2, 4, 4.6), 0.3)

def bar(x, y, z, w, d, h, m=green, e=0.006): return box("body", (w, d, h), (x, y, z), m, e, 3)
def soft(w, d, h, at, m, rot=0.0, amp=0.012):
    """A folded length of cloth: full in the middle, thin at the rim, never quite square."""
    v, f = [], []; N, M = 30, 14; seed = random.random() * 50; c, s_ = math.cos(rot), math.sin(rot); sg = lambda q, p: math.copysign(abs(q) ** p, q)
    for j in range(M + 1):
        ph = -math.pi / 2 + math.pi * j / M
        for i in range(N):
            a = math.tau * i / N; r = abs(math.cos(ph)) ** 0.3; x = sg(math.cos(a), 0.22) * r; y = sg(math.sin(a), 0.22) * r; z = sg(math.sin(ph), 0.75); k = nz.noise(Vector((x * 1.6 + seed, y * 1.6, z))) * amp
            x, y, z = x * w / 2 + k, y * d / 2 + k, z * h / 2 + k * 0.7; v.append((at[0] + x * c - y * s_, at[1] + x * s_ + y * c, at[2] + z))
    for j in range(M):
        for i in range(N): f.append((j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i))
    return put(mesh("body", v, f), "body", m)
def stack(x, y, z, w, d, n, first=0):
    for q in range(n): soft(w * random.uniform(0.92, 1.04), d * random.uniform(0.92, 1.03), 0.052, (x + random.uniform(-0.01, 0.01), y + random.uniform(-0.012, 0.012), z + 0.026 + q * 0.047), CLOTH[(first + q * 4) % 9], random.uniform(-0.05, 0.05))

# The room behind the glass.
by = 1.45; H = 2.62
bar(0, by, 1.35, 4.0, 0.06, 2.6, plaster); bar(0, 0.55, 0.09, 4.0, 1.9, 0.06, floor); bar(0, 0.55, H + 0.1, 4.0, 1.9, 0.05, plaster)
for x in (-1.97, 1.97): bar(x, 0.55, 1.35, 0.06, 1.9, 2.6, plaster)
for x in (-1.9, -0.95, 0.0, 0.95, 1.9): bar(x, by - 0.2, 1.25, 0.04, 0.36, 2.3, dark)
for z in (0.5, 0.98, 1.44, 1.9, 2.36):
    bar(0, by - 0.2, z, 3.84, 0.38, 0.032, wood, 0.004)
    if z > 2.3: continue
    for c in range(4):
        x = -1.83 + c * 0.95; end = x + 0.84
        while x < end - 0.2:
            w = random.uniform(0.24, 0.34); r = random.random()
            if r < 0.72: stack(x + w / 2, by - 0.22, z + 0.016, w, 0.3, random.randint(3, 6), random.randint(0, 8))
            elif r < 0.86:
                for q in range(3): cyl("body", 0.042, 0.3, (x + 0.06 + q * 0.085, by - 0.22, z + 0.06), random.choice(CLOTH), (math.pi / 2, 0, 0), 28, bevel=0.01)
            else: bar(x + w / 2, by - 0.22, z + 0.11, w * 0.9, 0.28, 0.18, card, 0.006)
            x += w + 0.035
# Garments on a brass rail: cloth hangs in folds that open towards the hem.
tube("body", [(-1.75, 0.5, 1.98), (-0.45, 0.5, 1.98)], 0.013, gold, 12)
for x in (-1.75, -0.45): tube("body", [(x, 0.5, 2.6), (x, 0.5, 1.98)], 0.01, gold, 10)
for k in range(9):
    x = -1.62 + k * 0.13; m = CLOTH[(k * 4 + 1) % 9]; L = random.uniform(0.95, 1.2); seed = random.random() * 9; v, f = [], []; N, M = 40, 22
    for j in range(M + 1):
        h = j / M; half = 0.05 + 0.17 * min(1, h * 7) ** 0.6 + 0.035 * h; thick = 0.018 + 0.018 * min(1, h * 5) + 0.02 * h
        for i in range(N):
            a = math.tau * i / N; fold = 1 + 0.5 * h * math.sin(a * 7 + seed + h * 1.5) * 0.6; v.append((x + math.sin(a) * thick * fold + 0.01 * math.sin(h * 5 + seed), 0.5 + math.cos(a) * half * (1 + 0.05 * h * math.sin(a * 5 + seed)), 1.93 - h * L))
    for j in range(M):
        for i in range(N): f.append((j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i))
    put(mesh("body", v, f), "body", m); tube("body", [(x, 0.5, 1.9), (x, 0.5, 1.955), (x, 0.515, 1.985), (x, 0.5, 2.0), (x, 0.485, 1.985)], 0.004, iron, 8)
bar(0.95, 0.75, 0.55, 1.1, 0.5, 0.86, dark, 0.01); bar(0.95, 0.75, 1.0, 1.18, 0.58, 0.045, wood, 0.012); stack(0.65, 0.72, 1.02, 0.34, 0.28, 4, 3); bar(1.2, 0.78, 1.13, 0.26, 0.22, 0.2, gold, 0.012); bar(1.2, 0.7, 1.27, 0.2, 0.03, 0.12, iron, 0.006)

# The front: pilasters, fascia and cornice, a glazed window over panels, and a door set back.
fy = -0.5
for x in (-1.92, 0.52, 1.92):
    bar(x, fy, 1.28, 0.2, 0.2, 2.5); bar(x, fy - 0.07, 1.45, 0.11, 0.09, 1.7, deep, 0.01); bar(x, fy - 0.03, 0.2, 0.26, 0.26, 0.34, green, 0.012); bar(x, fy - 0.02, 2.46, 0.25, 0.25, 0.07, green, 0.014); bar(x, fy - 0.02, 0.39, 0.23, 0.23, 0.03, green, 0.01)
bar(0, fy, 2.78, 4.16, 0.22, 0.52); bar(0, fy - 0.1, 2.78, 3.5, 0.03, 0.38, deep, 0.01)
for z, o, h in ((2.53, 0.04, 0.04), (3.05, 0.05, 0.035), (3.09, 0.1, 0.045), (3.135, 0.15, 0.04), (3.17, 0.18, 0.03)): bar(0, fy - o / 2, z, 4.2 + o * 1.6, 0.24 + o, h, green, 0.012)
bar(0, fy - 0.12, 3.2, 4.5, 0.46, 0.02, iron, 0.004)
for x in (-1.95, 1.95): bar(x, fy - 0.12, 2.8, 0.17, 0.2, 0.5, green, 0.03); ball("body", 0.07, (x, fy - 0.2, 2.96), green, (1, 0.7, 1.2))
text("body", "Bushal", 0.36, (0, fy - 0.125, 2.79), mat("Gold leaf", "#e2bb74", 0.42, kind="paint", wear=0.2, dirt=0.2), depth=0.016, font="serif", space=1.22)
bar(-0.7, fy, 0.18, 2.3, 0.24, 0.26, stone, 0.012); bar(-0.7, fy, 0.5, 2.3, 0.1, 0.42); bar(-0.7, fy - 0.03, 0.745, 2.36, 0.22, 0.06, green, 0.014)
for k in range(3): x = -1.46 + k * 0.76; bar(x, fy - 0.055, 0.51, 0.62, 0.03, 0.3, green, 0.012); bar(x, fy - 0.07, 0.51, 0.5, 0.03, 0.19, deep, 0.016)
for k in range(4): bar(-1.8 + k * 0.742, fy, 1.6, 0.045 if k in (0, 3) else 0.026, 0.07, 1.7, green, 0.008)
for z in (0.8, 2.06, 2.43): bar(-0.7, fy, z, 2.26, 0.07, 0.045 if z != 2.06 else 0.026, green, 0.008)
bar(-0.7, fy + 0.27, 0.74, 2.24, 0.44, 0.03, wood)
for x, w, n, c in ((-1.5, 0.36, 5, 2), (-1.02, 0.32, 3, 7), (-0.06, 0.36, 6, 0)): stack(x, fy + 0.26, 0.755, w, 0.28, n, c)
for k in range(4): cyl("body", 0.05, 0.62 - k * 0.05, (-0.66 + k * 0.09, fy + 0.3, 1.06 - k * 0.02), CLOTH[(k * 2 + 1) % 9], (0.08, 0.06 * k - 0.1, 0), 32, bevel=0.01)
dy = fy + 0.34
bar(1.22, dy, 0.14, 1.3, 0.9, 0.1, stone, 0.012); bar(0.72, fy + 0.2, 1.3, 0.16, 0.4, 2.4, deep); bar(1.72, fy + 0.2, 1.3, 0.16, 0.4, 2.4, deep); bar(1.22, dy, 2.36, 0.96, 0.08, 0.12)
for x in (0.87, 1.57): bar(x, dy, 1.24, 0.13, 0.06, 2.1)
for z, h in ((0.3, 0.2), (0.92, 0.13), (2.22, 0.13)): bar(1.22, dy, z, 0.62, 0.06, h)
bar(1.22, dy, 0.62, 0.6, 0.03, 0.5, deep); bar(1.22, dy - 0.02, 0.62, 0.44, 0.03, 0.34, green, 0.016); bar(1.22, dy - 0.035, 0.92, 0.26, 0.012, 0.06, gold, 0.004); tube("body", [(0.9, dy - 0.03, 1.2), (0.9, dy - 0.09, 1.22), (0.9, dy - 0.09, 1.44), (0.9, dy - 0.03, 1.46)], 0.013, gold, 12)

# The awning: old canvas that sags between its ribs.
n = 18; Wd = 3.9
def cloth(u, s_): sag = 0.035 * math.sin(math.pi * s_) * (0.55 + 0.45 * math.cos(u * math.tau * 4)) + 0.012 * nz.noise(Vector((u * 14, s_ * 4, 2))); return (-Wd / 2 + Wd * u, fy - 0.16 - 0.86 * s_, 2.5 - 0.36 * s_ - sag)
for k in range(n):
    v, f = [], []; X, Y = 6, 16
    for j in range(Y + 1):
        for i in range(X + 1): v.append(cloth((k + i / X) / n, j / Y))
    for q in range(1, 5):
        for i in range(X + 1): u = (k + i / X) / n; e = cloth(u, 1); d = 0.15 + 0.035 * math.sin(math.pi * i / X); v.append((e[0], e[1] - 0.008 - 0.02 * math.sin(u * 46) * q / 4, e[2] - d * q / 4))
    for j in range(Y + 4):
        for i in range(X): a = j * (X + 1) + i; f.append((a, a + X + 1, a + X + 2, a + 1))
    o = put(mesh("body", v, f), "body", awn[k % 2]); s_ = o.modifiers.new("S", "SOLIDIFY"); s_.thickness = 0.005
tube("body", [cloth(0, 1), cloth(1, 1)], 0.014, iron, 10)
for u in (0.004, 0.996): e = cloth(u, 1); tube("body", [(e[0], fy - 0.1, 1.72), (e[0], e[1] + 0.02, e[2] - 0.02)], 0.012, iron, 10)

# Light: warm bulbs inside, two lamps over the name, the last blue of the evening outside.
for x in (-1.3, -0.2, 1.1): tube("body", [(x, 0.15, 2.65), (x, 0.15, 2.3)], 0.005, iron, 6); cyl("body", 0.14, 0.1, (x, 0.15, 2.25), gold, sides=48, r2=0.035); ball("body", 0.034, (x, 0.15, 2.19), bulb); lamp((x, 0.15, 2.1), 95, "#ffbd78", 0.04)
for x in (-1.1, 1.1): tube("body", [(x, fy - 0.2, 3.2), (x, fy - 0.3, 3.44), (x, fy - 0.5, 3.48), (x, fy - 0.6, 3.36)], 0.012, iron, 10); cyl("body", 0.085, 0.1, (x, fy - 0.61, 3.31), iron, (-0.35, 0, 0), 40, r2=0.03); l_ = area((x, fy - 0.62, 3.26), (x, fy - 0.05, 2.7), 0.07, 26, "#ffcf94")
# An olive in an old pot, crates, and the stool with the last parcel.
def tree(x, y, h, s):
    cyl("body", 0.19 * s, 0.4 * s, (x, y, 0.04 + 0.2 * s), clay, sides=64, r2=0.25 * s, bevel=0.012); cyl("body", 0.272 * s, 0.07 * s, (x, y, 0.04 + 0.4 * s), clay, sides=64, r2=0.276 * s, bevel=0.016); cyl("body", 0.235 * s, 0.02, (x, y, 0.06 + 0.42 * s), soil, sides=48)
    p = [(x + 0.03 * math.sin(k * 1.1), y + 0.025 * math.cos(k * 1.7), 0.05 + 0.4 * s + (h - 0.4 * s) * k / 8) for k in range(9)]
    for a in range(3): tube("body", [(q[0] + 0.016 * math.cos(a * 2.1 + k * 0.5), q[1] + 0.016 * math.sin(a * 2.1 + k * 0.5), q[2]) for k, q in enumerate(p)], 0.02, bark, 10)
    for a in range(7): d = Vector((math.cos(a * 2.4) * 0.3, math.sin(a * 2.4) * 0.3, 0.32 + 0.05 * a)) * s; tube("body", [p[-2], tuple(Vector(p[-2]) + d * 0.5 + Vector((0, 0, 0.03))), tuple(Vector(p[-2]) + d)], 0.009, bark, 6)
    for a in range(6): foliage("leaves", (x + 0.2 * s * math.cos(a * 1.9), y + 0.2 * s * math.sin(a * 1.9), h + (0.1 + 0.07 * a) * s), (0.23 * s, 0.23 * s, 0.2 * s), leaf, 130, 0.17 * s)
tree(2.2, -1.02, 1.25, 1.15); tree(-2.35, -0.85, 0.95, 0.95)
def crate(x, y, z, w, d, h, r):
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(r, 4, "Z")
    for k in range(3):
        zz = h * (k + 0.5) / 3
        for s_ in (-1, 1):
            for size, at in (((w, 0.016, h / 3 - 0.02), (0, s_ * d / 2, zz)), ((0.016, d, h / 3 - 0.02), (s_ * w / 2, 0, zz))): o = box("body", size, (0, 0, 0), wood, 0.003, 2); o.matrix_world = M @ Matrix.Translation(at)
    for a in (-1, 1):
        for b in (-1, 1): o = box("body", (0.035, 0.035, h), (0, 0, 0), dark, 0.004, 2); o.matrix_world = M @ Matrix.Translation((a * (w / 2 - 0.026), b * (d / 2 - 0.026), h / 2))
    o = box("body", (w - 0.02, d - 0.02, 0.015), (0, 0, 0), wood, 0.002, 1); o.matrix_world = M @ Matrix.Translation((0, 0, 0.02))
crate(1.32, -1.3, 0.04, 0.56, 0.4, 0.34, 0.22)
for k in range(5): cyl("body", 0.055, 0.6, (1.14 + k * 0.085, -1.3 + 0.05 * (k % 2) + k * 0.018, 0.36), CLOTH[(k * 2) % 9], (0.1 - 0.05 * k, 0.12 * (k - 2) * 0.6, 0), 32, bevel=0.012)
sx, sy = -0.62, -1.35
cyl("body", 0.2, 0.04, (sx, sy, 0.56), dark, sides=64, bevel=0.012)
for a in range(4): t = a * math.pi / 2 + 0.5; tube("body", [(sx + 0.12 * math.cos(t), sy + 0.12 * math.sin(t), 0.55), (sx + 0.19 * math.cos(t), sy + 0.19 * math.sin(t), 0.04)], 0.017, dark, 12); u = t + math.pi / 2; tube("body", [(sx + 0.163 * math.cos(t), sy + 0.163 * math.sin(t), 0.24), (sx + 0.163 * math.cos(u), sy + 0.163 * math.sin(u), 0.24)], 0.01, dark, 8)
q = "item"; wrap = mat("Wrapping paper", "#9c7a55", 0.75); satin = mat("Satin ribbon", "#6e1f25", 0.32, kind="cloth", sheen=0.8)
box(q, (0.3, 0.3, 0.2), (sx, sy, 0.685), wrap, 0.009, 3, (0, 0, 0.35))
for a in (0.35, 0.35 + math.pi / 2): box(q, (0.032, 0.3045, 0.2045), (sx, sy, 0.685), satin, 0.0015, 1, (0, 0, a))
for a, L in ((0.75, 0.11), (3.7, 0.11), (2.1, 0.12), (5.3, 0.12)):
    v, f = [], []; d = Vector((math.cos(a), math.sin(a), 0)); e = Vector((-d.y, d.x, 0)); loop = a < 4 and a != 2.1
    for j in range(15): h = j / 14; p = Vector((sx, sy, 0.79)) + d * (L * (math.sin(h * math.pi) if loop else h)) + Vector((0, 0, (0.055 * math.sin(h * math.tau) * -1 + 0.03 * math.sin(h * math.pi)) if loop else 0.02 * math.sin(h * 9))); v += [tuple(p - e * 0.016), tuple(p + e * 0.016)]
    for j in range(14): f.append((2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2))
    o = put(mesh(q, v, f), q, satin); s_ = o.modifiers.new("S", "SOLIDIFY"); s_.thickness = 0.0025
ball(q, 0.018, (sx, sy, 0.795), satin, (1, 1, 0.7))
kit_s = __import__("kit").surroundings; kit_s("night", 1.7, 0.6, "#a9c0ff"); area((-4.5, -5, 6), (0, -0.5, 1), 3.0, 900, "#8fb0ff"); area((4.6, -3.4, 2.6), (0.4, -0.8, 0.8), 0.6, 210, "#ffb56b"); lamp((0, -0.15, 1.3), 34, "#ffb56b", 0.3); lamp((-1.0, 0.9, 1.0), 26, "#ffb56b", 0.3)
camera((-2.7, -11.2, 2.15), (0, 0, 1.5), 24)
build("shop", {"item": (sx, sy, 0.585)}, still=(1600, 1000), groups=[(None, ["item"], None), (["item"], [], None)], fine=("leaves",))
