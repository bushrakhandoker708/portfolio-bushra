"""Relevia: the drawing on its first page (a bench, a tree, a low sun and a letter), as a real place just after sunrise. The bench is free."""
from kit import *
from mathutils import noise
start()
grass = mat("Grass soil", "#27301b", 0.9, grain=0.3, scale=40, vary=0.4); blade = mat("Grass blade", "#4c6a33", 0.5); blade2 = mat("Grass blade light", "#8b8c4a", 0.5)
bark = mat("Bark", "#4a3d31", 0.92, grain=0.9, scale=16); leaf = mat("Leaf", "#4d6b35", 0.45); heart = mat("Heart of tree", "#254b33", 0.9)
wood = mat("Bench", "#6b5743", 0.62, stretch=(8, 1, 1)); iron = mat("Iron", "#23262c", 0.45, 0.6)
blue = mat("Blue coat", "#3c62b4", 0.9, grain=0.35, scale=120); pink = mat("Pink coat", "#d06a86", 0.9, grain=0.35, scale=120); skin = mat("Skin", "#c08c68", 0.6); hair = mat("Hair", "#2a1d1b", 0.85, grain=0.5, scale=50); trousers = mat("Trousers", "#2c3448", 0.9, grain=0.2, scale=90)
paper = mat("Paper", "#e4d6ba", 0.8, grain=0.06, scale=80); flap = mat("Flap", "#e2c7a2", 0.8, grain=0.06, scale=80); wax = mat("Wax", "#6b1a1d", 0.35); stamp = mat("Stamp", "#b86a55", 0.8)
sun = mat("Sun", "#ffa63c", 0.5, glow=1.5); flower = mat("Flower", "#f4e6cf", 0.7); flower2 = mat("Flower pink", "#c98a98", 0.7); path = mat("Stone path", "#4d4234", 0.95, grain=0.5, scale=26, vary=0.2)

def H(x, y): return 0.42 * math.exp(-((x + 0.35) ** 2 + (y - 0.35) ** 2) / 3.4) + 0.07 * noise.noise(Vector((x * 0.9, y * 0.9, 2))) - 0.02 * max(0, x * x + y * y - 4)
N = 90; R = 3.4
v = [(-R + 2 * R * i / N, -R + 2 * R * j / N, 0) for j in range(N + 1) for i in range(N + 1)]; v = [(x, y, H(x, y)) for x, y, _ in v]
put(mesh("body", v, [(j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i) for j in range(N) for i in range(N)]), "body", grass)
SWAY = 0.2  # the fourth channel of a corner at 1 means this many metres of travel in a strong gust
def green(v, f, sway, m):
    o = mesh("leaves", v, f); o.data.attributes.new("sway", "FLOAT", "POINT").data.foreach_set("value", [min(1, w / SWAY) for w in sway]); return put(o, "leaves", m, smooth=False)
straw = mat("Grass blade dry", "#a08a52", 0.6); dark = mat("Grass blade dark", "#34532c", 0.5); seed = mat("Leaf seed", "#b09a68", 0.7); fallen = mat("Leaf fallen", "#7a5230", 0.7); leaf2 = mat("Leaf young", "#74823c", 0.42)
def way(y): return 0.55 + 0.35 * math.sin(y * 1.6) + 0.05 * noise.noise(Vector((0, y * 3.1, 1)))
def wide(y, s=0): return 0.16 - 0.02 * y / -3 + 0.05 * noise.noise(Vector((s * 4, y * 4.3, 3)))
def patch(x, y, k, seed_): return noise.noise(Vector((x * k, y * k, seed_)))
def spot():
    a, q = random.uniform(0, math.tau), R * 0.98 * math.sqrt(random.random()); return q * math.cos(a), q * math.sin(a)
def trodden(x, y):
    """0 where feet go, 1 where nobody walks."""
    path_ = 1 if y > 0.1 else max(0, min(1, (abs(x - way(y)) - wide(y)) / 0.28)); seat = max(0, min(1, (math.hypot((x - 0.42) / 1.5, y - 0.16) - 0.12) / 0.32)); return min(path_, seat)
# The sun shines through a leaf as well as onto it.
def lit_through(m, share, tint):
    n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]; out = next(x for x in n if x.type == "OUTPUT_MATERIAL"); t = n.new("ShaderNodeBsdfTranslucent"); mix = n.new("ShaderNodeMixShader"); mix.inputs[0].default_value = share; c = n.new("ShaderNodeMix"); c.data_type = "RGBA"; c.blend_type = "MULTIPLY"; c.inputs[0].default_value = 1; c.inputs[7].default_value = tint
    l.new(b.inputs["Base Color"].links[0].from_socket, c.inputs[6]); l.new(c.outputs[2], t.inputs[0]); l.new(b.outputs[0], mix.inputs[1]); l.new(t.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], out.inputs[0])
for m_ in (blade, dark, leaf, leaf2, straw): lit_through(m_, 0.42, (2.1, 2.2, 0.75, 1))
class Sward:
    def __init__(self): self.v, self.f, self.s = [], [], []
    def blade(self, x, y, h, w, lean, way_, curl=2.0, twist=0.0, steps=3):
        z = H(x, y) - 0.004; dx, dy = math.cos(way_), math.sin(way_); i = len(self.v)
        for k in range(steps):
            u = k / steps; r = h * lean * u ** curl; up = h * u * (1 - 0.3 * lean * u); t = twist * u; nx, ny = -math.sin(way_ + t), math.cos(way_ + t); q = w * (1 - u ** 1.6) + 0.0006
            self.v += [(x + dx * r - nx * q, y + dy * r - ny * q, z + up), (x + dx * r + nx * q, y + dy * r + ny * q, z + up)]; self.s += [0.5 * h * u ** 1.7] * 2
            if k: j = i + 2 * k; self.f.append((j - 2, j - 1, j + 1, j))
        self.v.append((x + dx * h * lean, y + dy * h * lean, z + h * (1 - 0.3 * lean) * (1 if lean < 0.9 else 0.8))); self.s.append(0.5 * h); j = i + 2 * steps; self.f.append((j - 2, j - 1, j)); return self.v[-1]
# Grass is never one thing: a short trodden turf, taller growth in patches, dry stalks from last year, and all of it leaning a little the way the wind usually blows.
turf, meadow, deep, old = Sward(), Sward(), Sward(), Sward()
for _ in range(34000):
    x, y = spot(); t = trodden(x, y)
    if random.random() > t * 1.3: continue
    turf.blade(x, y, random.uniform(0.028, 0.085) * (0.6 + 0.4 * t), random.uniform(0.002, 0.004), random.uniform(0.2, 1.1), random.uniform(0, math.tau), twist=random.uniform(-0.6, 0.6), steps=2)
done = 0
while done < 3000:
    x, y = spot(); rich = patch(x, y, 0.85, 7) + 0.55 * patch(x, y, 2.3, 4); trunk = math.exp(-((x + 1.15) ** 2 + (y - 0.55) ** 2) / 0.09); t = trodden(x, y)
    if random.random() > 0.26 + 1.7 * max(0, rich) + trunk or t < 0.3: continue
    done += 1; tall = (0.075 + 0.2 * max(0, min(1, rich * 1.5 + 0.2)) ** 1.3 + 0.07 * trunk) * t; kind = deep if patch(x, y, 1.4, 21) > 0.1 else meadow; spread = random.uniform(0.012, 0.05)
    for _ in range(random.randint(3, 12)): kind.blade(x + random.gauss(0, spread), y + random.gauss(0, spread), tall * min(1.6, random.lognormvariate(-0.1, 0.36)), random.uniform(0.0026, 0.0062), min(1.25, abs(random.gauss(0.45, 0.32))), random.gauss(0.35, 1.35), random.uniform(1.6, 2.8), random.uniform(-1.4, 1.4))
for _ in range(1500):
    x, y = spot()
    if trodden(x, y) > 0.6 and patch(x, y, 1.1, 31) > -0.12: old.blade(x, y, random.uniform(0.06, 0.2), random.uniform(0.0015, 0.0035), random.uniform(0.4, 1.4), random.uniform(0, math.tau), twist=random.uniform(-1, 1))
heads = Sward()
for _ in range(230):
    x, y = spot()
    if trodden(x, y) < 0.8 or patch(x, y, 0.85, 7) < -0.05: continue
    h = random.uniform(0.2, 0.36); a = random.gauss(0.3, 0.9); ln = random.uniform(0.12, 0.55); old.blade(x, y, h, 0.0016, ln, a, 2.4)
    for k in range(16):
        u = 0.74 + 0.26 * k / 15; r = h * ln * u ** 2.4; z = H(x, y) + h * u * (1 - 0.3 * ln * u); t = k * 2.4; i = len(heads.v); c_, s_ = math.cos(t) * 0.006, math.sin(t) * 0.006; px, py = x + math.cos(a) * r, y + math.sin(a) * r
        heads.v += [(px, py, z), (px + c_, py + s_, z + 0.007), (px + c_ * 0.8, py + s_ * 0.8, z + 0.017)]; heads.s += [0.5 * h * u ** 1.7] * 3; heads.f.append((i, i + 1, i + 2))
for w_, m_ in ((turf, blade), (meadow, blade), (deep, dark), (old, straw), (heads, seed)): green(w_.v, w_.f, w_.s, m_)
# A worn path up to the bench: trodden earth with an uneven edge, and the stones that work their way out of it.
vs, fs = [], []
for k in range(90):
    y = -3.2 + 3.15 * k / 89
    for j in range(9): q = j / 4 - 1; x = way(y) + q * wide(y, 1 if q > 0 else -1) * 1.12; vs.append((x, y, H(x, y) + 0.011 * (1 - abs(q) ** 3) - 0.004 * (1 - q * q) + 0.006 * noise.noise(Vector((x * 14, y * 14, 5)))))
    if k: i = len(vs) - 9; fs += [(i + j - 9, i + j - 8, i + j + 1, i + j) for j in range(8)]
put(mesh("body", vs, fs), "body", path)
pebble = mat("Stone pebble", "#6d675e", 0.85, grain=0.4, scale=20)
for _ in range(150):
    y = random.uniform(-3.0, 0.0); side = random.choice((-1, 1)); x = way(y) + side * wide(y, side) * min(1.15, abs(random.gauss(0.85, 0.3))); r = min(0.034, random.lognormvariate(-4.6, 0.45)); o = ball("body", r, (x, y, H(x, y) + r * 0.2), pebble, (random.uniform(0.8, 1.4), random.uniform(0.8, 1.2), random.uniform(0.45, 0.7)), 1); o.rotation_euler = (0, 0, random.uniform(0, 3))
# The tree grows: a trunk divides into limbs, limbs into branches, branches into twigs, and leaves sit along the twigs. The gaps come by themselves.
tx, ty = -1.15, 0.55; z0 = H(tx, ty); crown = Vector((tx, ty, z0 + 1.0)); foliage_v = {leaf: Sward(), leaf2: Sward()}
def stem(points, r0, r1, sides, flare=0.0, part="leaves"):
    v, f, sw = [], [], []; P = [Vector(p) for p in points]; n = (len(P) - 1) * (6 if flare else 3 if sides > 5 else 1)
    def at(u): u *= len(P) - 1; i = min(int(u), len(P) - 2); k = u - i; a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]; return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3)
    for j in range(n + 1):
        u = j / n; c = at(u); d = (at(min(1, u + 0.02)) - at(max(0, u - 0.02))).normalized(); x = d.cross(Vector((0.13, 1, 0.1))).normalized(); y = d.cross(x); r = r0 + (r1 - r0) * u ** 0.85
        for k in range(sides):
            a = math.tau * k / sides; ridge = 0.1 * abs(math.sin(a * 5.5 + 3 * noise.noise(Vector((u * 4, a, 2))))) if flare else 0
            q = r * (1 + ridge + 0.2 * noise.noise(Vector((math.cos(a) * 1.8, math.sin(a) * 1.8, u * 5 + r0 * 40))) + flare * math.exp(-u * 7) * (0.5 + 0.7 * max(0, math.sin(a * 4 + 1)))); p = c + (x * math.cos(a) + y * math.sin(a)) * q; v.append(tuple(p)); sw.append(bend(c))
    f = [(j * sides + k, j * sides + (k + 1) % sides, (j + 1) * sides + (k + 1) % sides, (j + 1) * sides + k) for j in range(n) for k in range(sides)]
    if part == "body": put(mesh("body", v, f), "body", bark)
    else: green(v, f, sw, bark)
def bend(p): return 0.075 * min(1.3, max(0, (p - crown).length - 0.08)) ** 1.35  # a limb gives more the further it is from the trunk
def leaf_at(p, d):
    out = (d * 0.6 + Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-0.75, 0.45)))).normalized(); side = out.cross(Vector((random.gauss(0, 0.45), random.gauss(0, 0.45), 1))).normalized(); up = side.cross(out)
    L = random.uniform(0.036, 0.078); W = L * random.uniform(0.23, 0.34); q = foliage_v[leaf2 if random.random() < 0.2 else leaf]; i = len(q.v); fold = random.uniform(0.15, 0.6); p0 = p + out * 0.012
    tip = L * random.uniform(0.08, 0.4); twist = random.uniform(-0.35, 0.35)
    for u, w_, lift in ((0.0, 0, 0), (0.24, 0.8, 1), (0.24, -0.8, 1), (0.52, 1, 1), (0.52, 0, 0), (0.52, -1, 1), (0.8, 0.52, 0.8), (0.8, -0.52, 0.8), (1.0, 0, 0)): q.v.append(tuple(p0 + out * L * u + side * W * w_ + up * (W * abs(w_) * fold * lift + W * w_ * twist * u - tip * u * u)))
    s = bend(p); q.s += [s, s + 0.004, s + 0.004, s + 0.008, s + 0.006, s + 0.008, s + 0.011, s + 0.011, s + 0.014]; q.f += [(i, i + 1, i + 3, i + 4), (i, i + 4, i + 5, i + 2), (i + 3, i + 6, i + 4), (i + 4, i + 7, i + 5), (i + 4, i + 6, i + 8), (i + 4, i + 8, i + 7)]
def grow(p, d, length, r, level):
    steps = [5, 5, 4, 3][level]; pts = [Vector(p)]; d = d.normalized()
    for k in range(steps):
        d = (d + Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 0.8))) * [0.05, 0.2, 0.26, 0.28][level] + Vector((0, 0, [0.1, 0.1, 0.02, -0.06][level]))).normalized(); pts.append(pts[-1] + d * length / steps)
    stem(pts, r, r * 0.45, [0, 9, 5, 3][level])
    if level == 3:
        for k in range(58):
            u = 0.15 + 0.85 * random.random() ** 0.8; i = min(int(u * steps), steps - 1); leaf_at(pts[i].lerp(pts[i + 1], u * steps - i) + Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))) * 0.022, d)
        return
    n = [0, 7, 6][level]
    for k in range(n):
        u = 0.32 + 0.68 * (k + random.random() * 0.6) / n; i = min(int(u * steps), steps - 1); q = pts[i].lerp(pts[i + 1], min(1, u * steps - i)); a = k * 2.4 + random.uniform(-0.5, 0.5); axis = (pts[i + 1] - pts[i]).normalized(); s = axis.cross(Vector((0.1, 0.2, 1))).normalized(); t = axis.cross(s)
        grow(q, axis * (0.75 if k < n - 1 else 1.6) + (s * math.cos(a) + t * math.sin(a)) * 0.95, length * random.uniform(0.42, 0.68) * (1.1 - 0.35 * u), r * 0.45, level + 1)
trunk = [(tx - 0.03, ty, z0 - 0.1), (tx + 0.03, ty, z0 + 0.3), (tx - 0.05, ty + 0.02, z0 + 0.65), (tx + 0.02, ty, z0 + 1.0), (tx + 0.13, ty + 0.03, z0 + 1.4)]
stem(trunk, 0.135, 0.06, 40, 0.9, "body")
for k, (u, long_, rise) in enumerate(((0.62, 1.0, 0.35), (0.7, 1.12, 0.5), (0.76, 0.9, 0.55), (0.84, 1.05, 0.75), (0.9, 0.95, 0.95), (0.97, 0.9, 1.3), (1.0, 1.0, 2.4))):
    a = k * 2.4 + 0.5; i = min(3, int(u * 4)); p = Vector(trunk[i]).lerp(Vector(trunk[i + 1]), u * 4 - i); grow(p, Vector((math.cos(a), math.sin(a) * 0.9, rise)), long_, 0.048, 1)
for m_, q in foliage_v.items(): green(q.v, q.f, q.s, m_)
# Last year's leaves, where they fell.
litter = Sward()
for _ in range(420):
    a, q = random.uniform(0, math.tau), abs(random.gauss(0, 0.75)); x, y = tx + math.cos(a) * q, ty + math.sin(a) * q; t = random.uniform(0, math.tau); L = random.uniform(0.02, 0.042); z = H(x, y) + random.uniform(0.004, 0.02); i = len(litter.v); c_, s_ = math.cos(t) * L, math.sin(t) * L
    litter.v += [(x, y, z), (x + c_ - s_ * 0.5, y + s_ + c_ * 0.5, z + 0.012), (x + c_ * 2, y + s_ * 2, z + 0.004), (x + c_ + s_ * 0.5, y + s_ - c_ * 0.5, z + 0.01)]; litter.s += [0, 0.002, 0.003, 0.002]; litter.f += [(i, i + 1, i + 2), (i, i + 2, i + 3)]
green(litter.v, litter.f, litter.s, fallen)
print("DONE growing", sum(len(o.data.vertices) for o in bpy.context.scene.objects if o.get("part") == "leaves"), "corners", flush=True)
# Bench
bx, by = 0.42, 0.42; bz = H(bx, by) + 0.02
for k in range(3): box("body", (1.5, 0.09, 0.045), (bx, by - 0.12 + k * 0.11, bz + 0.36), wood, 0.008)
for k in range(2): box("body", (1.5, 0.04, 0.11), (bx, by + 0.2 + k * 0.025, bz + 0.55 + k * 0.15), wood, 0.008, rot=(-0.16, 0, 0))
for s in (-0.62, 0.62):
    tube("body", [(bx + s, by - 0.17, bz - 0.06), (bx + s, by - 0.15, bz + 0.34), (bx + s, by + 0.14, bz + 0.34), (bx + s, by + 0.25, bz + 0.78)], 0.024, iron); tube("body", [(bx + s, by + 0.14, bz + 0.34), (bx + s, by + 0.2, bz - 0.06)], 0.024, iron)
e = Matrix.Translation((0.36, by + 0.03, bz + 0.545)) @ Matrix.Rotation(0.1, 4, "Z") @ Matrix.Rotation(1.28, 4, "X") @ Matrix.Scale(0.5, 4)
def lay(o): o.matrix_world = e @ o.matrix_world; return o
bpy.context.view_layer.update()
for o in (box("letter", (0.95, 0.62, 0.02), (0, 0, 0), paper, 0.006), put(mesh("letter", [(-0.46, 0.3, 0.014), (0.46, 0.3, 0.014), (0, -0.06, 0.026)], [(0, 2, 1)]), "letter", flap, smooth=False), cyl("letter", 0.07, 0.022, (0, -0.05, 0.034), wax, bevel=0.008), box("letter", (0.12, 0.15, 0.004), (0.37, 0.2, 0.02), stamp, 0.001)):
    bpy.context.view_layer.update(); lay(o)
# Small flowers, in company rather than evenly spread. They move with the grass, so they carry their light the same way.
petals, pinks, stalks = Sward(), Sward(), Sward(); yellow = Sward(); placed = 0
while placed < 95:
    x, y = spot()
    if trodden(x, y) < 0.7 or patch(x, y, 1.3, 51) < 0.06 + 0.25 * random.random(): continue
    placed += 1; h = random.uniform(0.07, 0.17); a = random.gauss(0.3, 1.2); tip = Vector(stalks.blade(x, y, h, 0.0016, random.uniform(0.05, 0.4), a)); q = pinks if random.random() < 0.3 else petals; n = random.choice((9, 11, 13)); r = random.uniform(0.013, 0.021); tilt = Vector((random.gauss(0.1, 0.3), random.gauss(-0.25, 0.3), 1)).normalized(); e1 = tilt.cross(Vector((0, 1, 0))).normalized(); e2 = tilt.cross(e1)
    for k in range(n):
        t = math.tau * k / n; d = e1 * math.cos(t) + e2 * math.sin(t); g = tilt.cross(d); i = len(q.v); q.v += [tuple(tip), tuple(tip + d * r * 0.7 + g * r * 0.2 + tilt * 0.002), tuple(tip + d * r * random.uniform(0.9, 1.1)), tuple(tip + d * r * 0.7 - g * r * 0.2 + tilt * 0.002)]; q.s += [0.5 * h] * 4; q.f += [(i, i + 1, i + 2, i + 3)]
    i = len(yellow.v); yellow.v += [tuple(tip + (e1 * math.cos(k * 1.257) + e2 * math.sin(k * 1.257)) * r * 0.26 + tilt * 0.003) for k in range(5)]; yellow.s += [0.5 * h] * 5; yellow.f.append((i, i + 1, i + 2, i + 3, i + 4))
for w_, m_ in ((stalks, blade), (petals, flower), (pinks, flower2), (yellow, mat("Flower heart", "#c8952c", 0.7))): green(w_.v, w_.f, w_.s, m_)
__import__("kit").surroundings("sunrise", 0.7, 2.4, "#b9c6ff")
l_ = bpy.data.lights.new("Sun", "SUN"); l_.energy = 15; l_.angle = 0.02; l_.color = rgb("#ffb878")[:3]; o = bpy.data.objects.new("Sun", l_); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (Vector((-0.85, -0.62, -0.34))).to_track_quat("-Z", "Y").to_euler()
area((-3, -5, 4), (0, 0, 0.8), 4, 330, "#a9b8ff")
camera((0.2, -8.2, 2.1), (0, 0, 1.12), 29)
build("relevia", {"letter": (0.36, by + 0.03, bz + 0.545)}, still=(1200, 900), fine=("leaves",))
