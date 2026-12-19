"""WayLetter: a navy envelope, half open, with a paper city rising out of the letter inside it. Nothing stands on anything.
The passport cover, the stamp and the painting of Bath are the app's own artwork; the envelope follows its Celestial stationery."""
from kit import *
start()
A = lambda n: f"{ROOT}/renders/art-way-{n}.png"
navy = mat("Envelope navy", "#1b2b52", 0.72, grain=0.25, scale=120, edge=0.004, wear=0.12); lining = mat("Envelope lining", "#132046", 0.6, grain=0.1); gold = mat("Gold", "#c9a25c", 0.3, 1.0)
cream = mat("Paper invitation", "#eee2c8", 0.82, grain=0.12, scale=110); pale = mat("Paper pale", "#f3e9d4", 0.85, grain=0.1); blush = mat("Paper blush", "#d9b79f", 0.85, grain=0.1); plum = mat("Paper plum", "#7a3a45", 0.82, grain=0.1); teal = mat("Paper teal", "#24625c", 0.82, grain=0.1)
wax = mat("Wax", "#9a7432", 0.3, kind="ceramic", edge=0.01); leather = mat("Passport leather", "#4a1522", 0.55, kind="paint", wear=0.2); leaves = mat("Passport pages", "#e6d6b4", 0.9, kind="paper", grain=0.3)
pics = {k: mat("Art " + k, "#ffffff", 0.6, image=A(k), smudge=0, dirt=0, wear=0) for k in ("cover", "city_discovery", "bath")}
W, H = 2.5, 1.6
E = Matrix.Translation((0, 0, 0.0)) @ Matrix.Rotation(0.16, 4, "Z") @ Matrix.Rotation(-0.2, 4, "X")
def sheet(part, M, pts, y, m, thick=0.008, bevel=0.0015):
    """A flat piece of paper standing in the frame M: points are (across, up), y is how far back it lies."""
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])) < 0: pts = pts[::-1]
    n = len(pts); v = [M @ Vector((x, y, z)) for x, z in pts] + [M @ Vector((x, y + thick, z)) for x, z in pts]
    return put(mesh(part, v, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]), part, m, bevel, 1, smooth=False)
def picture(part, M, w, h, at, m):
    cx, y, cz = at; o = mesh(part, [tuple(M @ Vector((cx + x * w / 2, y, cz + z * h / 2))) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)]); uv = o.data.uv_layers.new(name="src")
    for q, t in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))): q.uv = t
    return put(o, part, m, smooth=False)
def rounded(w, h, r=0.05, n=6, cx=0, cz=0):
    return [(cx + sx * (w / 2 - r) + r * math.cos(t), cz + sz * (h / 2 - r) + r * math.sin(t)) for sx, sz, a in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)) for k in range(n + 1) for t in [math.radians(a + 90 * k / n)]]
x, z = W / 2, H / 2
sheet("env", E, rounded(W, H), 0.05, navy); sheet("env", E, rounded(W - 0.06, H - 0.06), 0.044, lining, 0.004)
sheet("env", E, [(-x, -z + 0.03), (-x, z - 0.02), (-0.1, -0.06), (-0.1, -0.2)], -0.036, navy); sheet("env", E, [(x, z - 0.02), (x, -z + 0.03), (0.1, -0.2), (0.1, -0.06)], -0.036, navy)
sheet("env", E, [(-x + 0.03, -z), (x - 0.03, -z), (0.16, -0.06), (0.06, 0.0), (-0.06, 0.0), (-0.16, -0.06)], -0.052, navy, 0.01)
for s_ in (-1, 1): tube("env", [tuple(E @ Vector((s_ * a, -0.056, b))) for a, b in ((x - 0.09, -z + 0.035), (0.17, -0.1), (0.06, -0.035), (0.0, -0.03))], 0.0042, gold, 6)
# The flap stands open behind the letter, with the lining and its gold stars towards the visitor and the seal still at its tip.
OPEN = 2.55; hinge = E @ Vector((0, 0.05, z)); F = E @ Matrix.Translation((0, 0.05, z)) @ Matrix.Rotation(OPEN, 4, "X")
tip = [(-x + 0.02, 0), (-0.2, -0.86), (-0.07, -0.95), (0.07, -0.95), (0.2, -0.86), (x - 0.02, 0)]
sheet("flap", F, tip, 0.0, navy); sheet("flap", F, [(a * 0.94, b * 0.94 - 0.012) for a, b in tip], 0.0085, lining, 0.003)
rnd = random.Random(5)
for k in range(46):
    v = -rnd.uniform(0.06, 0.8); u = rnd.uniform(-1, 1) * (x - 0.15) * (1 - abs(v) / 0.98); r = rnd.choice((0.006, 0.008, 0.011, 0.018)); ball("flap", r, tuple(F @ Vector((u, 0.013, v))), gold, (1, 0.3, 1), 1)
# The letter: a tall card with the painting of Bath at its head, and a street of cut paper folded out in front of it.
LIFT = 0.98; L = E @ Matrix.Translation((0, 0.004, LIFT))
sheet("letter", L, rounded(1.96, 2.1, 0.02, 2, 0, -0.05), 0.0, cream, 0.007)
picture("letter", L, 1.8, 1.35, (0, -0.0012, 0.3), pics["bath"])
def street(part, M, y, width, base, seed, m, tall, inset=0.05):
    """One row of houses cut from a single sheet, with the windows cut out: light comes through them."""
    r = random.Random(seed); pts = [(-width / 2, base)]; holes = []; X = -width / 2
    def win(cx, cz, w, h, arch=False):
        if arch: holes.append([(cx - w / 2, cz - h / 2), (cx + w / 2, cz - h / 2), (cx + w / 2, cz + h / 4)] + [(cx + w / 2 * math.cos(t), cz + h / 4 + w / 2 * math.sin(t)) for t in (0.5, 1.05, 1.57, 2.1, 2.64)] + [(cx - w / 2, cz + h / 4)])
        else: holes.append([(cx - w / 2, cz - h / 2), (cx + w / 2, cz - h / 2), (cx + w / 2, cz + h / 2), (cx - w / 2, cz + h / 2)])
    while X < width / 2 - 0.12:
        kind = r.choice(("gable", "gable", "flat", "dome", "tower", "gable", "steps")); w = min(width / 2 - X, {"tower": 0.15, "dome": 0.36}.get(kind, r.uniform(0.2, 0.32))); h = base + tall * r.uniform(0.55, 0.85) * (0.75 + 0.45 * math.cos((X + w / 2) / width * 2.4)); c = X + w / 2; b = X + w
        if kind == "gable": pts += [(X, h), (c, h + w * 0.62), (b, h)]; win(c, h + w * 0.14, 0.03, 0.055, True)
        elif kind == "flat": pts += [(X, h), (X - 0.012, h), (X - 0.012, h + 0.022), (b + 0.012, h + 0.022), (b + 0.012, h), (b, h)]
        elif kind == "steps": pts += [(X, h), (X + w * 0.2, h), (X + w * 0.2, h + 0.06), (X + w * 0.36, h + 0.06), (X + w * 0.36, h + 0.12), (b - w * 0.36, h + 0.12), (b - w * 0.36, h + 0.06), (b - w * 0.2, h + 0.06), (b - w * 0.2, h), (b, h)]
        elif kind == "dome": pts += [(X, h), (X + 0.03, h)] + [(c + (w / 2 - 0.03) * math.cos(t), h + (w / 2 - 0.03) * 0.9 * math.sin(t)) for t in [math.pi - math.pi * k / 14 for k in range(1, 7)]] + [(c - 0.012, h + w * 0.46), (c - 0.004, h + w * 0.72), (c + 0.004, h + w * 0.72), (c + 0.012, h + w * 0.46)] + [(c + (w / 2 - 0.03) * math.cos(t), h + (w / 2 - 0.03) * 0.9 * math.sin(t)) for t in [math.pi - math.pi * k / 14 for k in range(8, 14)]] + [(b - 0.03, h), (b, h)]
        else: h += 0.1; pts += [(X, h), (X - 0.014, h), (X - 0.014, h + 0.03), (X + 0.02, h + 0.03), (c, h + 0.28), (b - 0.02, h + 0.03), (b + 0.014, h + 0.03), (b + 0.014, h), (b, h)]; win(c, h - 0.08, 0.05, 0.1, True)
        n = max(1, int(w / 0.095)); zz = base + 0.09
        while zz < h - 0.07 - (0.12 if kind == "tower" else 0):
            for i in range(n):
                if r.random() < 0.9: win(X + w * (i + 0.5) / n, zz, 0.032, 0.052, kind in ("dome", "tower"))
            zz += 0.115
        X = b
    pts += [(width / 2, base), (width / 2, base - inset), (-width / 2, base - inset)]
    c = bpy.data.curves.new(part, "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = 0.005
    for ring in [pts] + holes:
        s = c.splines.new("POLY"); s.points.add(len(ring) - 1); s.use_cyclic_u = True
        for p, (a, b_) in zip(s.points, ring): p.co = (a, b_, 0, 1)
    o = bpy.data.objects.new(part, c); bpy.context.scene.collection.objects.link(o); o.matrix_world = M @ Matrix.Translation((0, y, 0)) @ Matrix.Rotation(math.pi / 2, 4, "X")
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target="MESH"); return put(bpy.context.view_layer.objects.active, part, m, smooth=False)
B0 = -0.16
for i, (y, w, m, t, sd) in enumerate(((-0.13, 1.82, blush, 0.5, 11), (-0.27, 1.7, pale, 0.42, 4), (-0.42, 1.54, plum, 0.24, 31))): street("letter", L, y, w, B0 - 0.04 * i, sd, m, t)
put(mesh("letter", [tuple(L @ Vector(p)) for p in ((-0.92, 0, B0 - 0.06), (0.92, 0, B0 - 0.06), (0.77, -0.44, B0 - 0.15), (-0.77, -0.44, B0 - 0.15))], [(0, 1, 2, 3)]), "letter", cream, smooth=False)
for q, y_ in ((-0.6, -0.2), (0.15, -0.2), (0.62, -0.2), (-0.2, -0.34), (0.45, -0.34)): lamp(tuple(L @ Vector((q, y_, B0 + 0.16))), 1.5, "#ffb765", 0.03)
for q in (-0.55, 0.05, 0.6): lamp(tuple(L @ Vector((q, -0.06, B0 + 0.2))), 1.1, "#ffb765", 0.03)
# The seal, pressed from gold wax as on the Celestial paper, holds the tip of the flap no longer: it lies against the pocket.
def seal(part, M, R_, m):
    rings = [(0.0, 0.05), (0.62, 0.05), (0.66, 0.062), (0.74, 0.064), (0.8, 0.045), (0.93, 0.04), (1.0, 0.02), (0.98, 0.0)]; N = 72; v = []
    for q, d in rings:
        for k in range(N): a = k / N * math.tau; wob = 1 + (0.055 * math.sin(a * 3 + 1) + 0.035 * math.sin(a * 5 + 2) + 0.02 * math.sin(a * 11)) * max(0, (q - 0.7) / 0.3); v.append(tuple(M @ Vector((R_ * q * wob * math.cos(a), -d * R_ * 4, R_ * q * wob * math.sin(a)))))
    put(mesh(part, v, [((r + 1) * N + k, (r + 1) * N + (k + 1) % N, r * N + (k + 1) % N, r * N + k) for r in range(len(rings) - 1) for k in range(N)]), part, m)
    moon = [(0.42 * math.cos(t), 0.42 * math.sin(t)) for t in [0.9 + k / 16 * 4.5 for k in range(17)]] + [(0.14 + 0.33 * math.cos(t), 0.06 + 0.33 * math.sin(t)) for t in [5.2 - k / 16 * 4.1 for k in range(17)]]
    sheet(part, M, [(a * R_, b * R_) for a, b in moon], -0.232 * R_, m, 0.04 * R_, 0.004)
SM = E @ Matrix.Translation((0.0, -0.056, -0.12)); seal("seal", SM, 0.2, wax)
# The passport leans in from the left, behind the envelope; the stamp drifts in front on the right.
P = Matrix.Translation((-1.28, 0.42, 0.62)) @ Matrix.Rotation(0.42, 4, "Z") @ Matrix.Rotation(0.2, 4, "Y") @ Matrix.Rotation(-0.14, 4, "X"); pw, ph = 1.12, 1.556
def slab(part, M, size, at, m, bevel): o = box(part, size, (0, 0, 0), m, bevel, 3); o.matrix_world = M @ Matrix.Translation(at); return o
slab("passport", P, (pw, 0.02, ph), (0, -0.07, 0), leather, 0.008); slab("passport", P, (pw, 0.02, ph), (0, 0.07, 0), leather, 0.008); slab("passport", P, (0.03, 0.14, ph), (-pw / 2 + 0.01, 0, 0), leather, 0.012)
for k in range(9): slab("passport", P, (pw - 0.06, 0.0115, ph - 0.07), (0.005 + 0.004 * ((k * 5) % 3), -0.052 + k * 0.013, 0), leaves, 0.002)
picture("passport", P, pw - 0.012, ph - 0.012, (0, -0.0815, 0), pics["cover"])
T = Matrix.Translation((1.12, -0.72, -0.42)) @ Matrix.Rotation(-0.3, 4, "Z") @ Matrix.Rotation(-0.22, 4, "Y") @ Matrix.Rotation(-0.12, 4, "X"); tw, th = 0.62, 0.558
def perforated(w, h, n=15, m_=13, r=0.0125):
    out = []
    for (ax, az), (bx, bz), k in (((-w, -h), (w, -h), n), ((w, -h), (w, h), m_), ((w, h), (-w, h), n), ((-w, h), (-w, -h), m_)):
        dx, dz = bx - ax, bz - az; q = math.hypot(dx, dz); ux, uz = dx / q, dz / q
        for i in range(k):
            c = q * (i + 0.5) / k
            for t in range(6): a = math.pi * t / 5; s_ = c - r * math.cos(a); d = r * math.sin(a); out.append((ax + ux * s_ - uz * d, az + uz * s_ + ux * d))
    return out
sheet("stamp", T, perforated(tw / 2 + 0.02, th / 2 + 0.02), 0.0, pale, 0.004, 0); picture("stamp", T, tw, th, (0, -0.0012, 0), pics["city_discovery"])
__import__("kit").surroundings("interior", 0.28, 2.1, "#b9c8f5"); area((-3.8, -4.2, 4.6), (0, 0, 0.6), 1.3, 620, "#ffd9ac"); strip = area((4.2, 2.6, 3.0), (0, 0, 0.6), 0.6, 420, "#9db8ff"); strip.data.shape = "RECTANGLE"; strip.data.size_y = 4; area((1.5, -5, -1.6), (0, 0, 0.2), 2.4, 60, "#d6b6a0")
camera((0.25, -9.2, 1.4), (0, 0, 0.62), 25)
piv = {"env": tuple(E.translation), "flap": tuple(hinge), "letter": tuple(L.translation), "seal": tuple(SM.translation), "passport": tuple(P.translation), "stamp": tuple(T.translation)}
build("wayletter", piv, {"flap": "env", "letter": "env", "seal": "env"}, still=(1200, 1200), groups=[(("letter",), ("env", "flap", "seal"), None), (("passport", "stamp"), ("env", "flap", "seal", "letter"), None), (None, ("letter",), None)])
