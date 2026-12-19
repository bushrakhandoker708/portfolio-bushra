"""The making table, as photographed: the blue and white chess set modelled by hand (Terra's Gambit), and the mosque painting on its easel."""
from kit import *
start()
IMG = os.path.join(ROOT, "..", "src", "assets", "img")
def picture(name, file):
    # Blender reads WebP only through a converted copy kept beside the renders.
    out = f"{ROOT}/renders/{file}.png"
    if not os.path.exists(out): raise SystemExit(f"missing {out}")
    return mat(name, "#ffffff", 0.55, image=out, smudge=0)
mosque, forest = picture("Mosque", "art-mosque"), picture("Forest", "art-forest")
oak = mat("Oak", "#4d3120", 0.4, grain=0.14, scale=10, vary=0.35, stretch=(1, 9, 1)); beech = mat("Beech", "#9c7347", 0.5, grain=0.1, scale=14, vary=0.2, stretch=(6, 6, 0.8)); linen = mat("Linen", "#d9cdb6", 0.95, grain=0.2, scale=120)
blue = mat("Clay blue", "#3d82b0", 0.4, smudge=0.08, dirt=0.45, coat=0.08, speck=0.12); white = mat("Clay white", "#d9dad8", 0.42, smudge=0.08, dirt=0.4, coat=0.06, speck=0.22); brass = mat("Brass", "#caa062", 0.3, 0.9)
# The board is wood painted by hand: the brush shows, and so do a few specks.
bluep = mat("Board blue paint", "#4a93bd", 0.42, kind="paint", wear=0.1, dirt=0.35, speck=0.25); whitep = mat("Board white paint", "#d6d6d2", 0.42, kind="paint", wear=0.12, dirt=0.45, speck=0.4)
dark = mat("Folded card", "#1b1c20", 0.6, kind="paper"); glass = mat("Jar", "#7f9b9a", 0.15); hairs = mat("Bristle", "#4a3424", 0.8); tube_m = mat("Paint tube", "#cfd3d6", 0.28, 0.85); cap_m = mat("Tube cap", "#17181b", 0.4, kind="paint", wear=0.1)
# Real pigments, in the order of a painter's palette: white, yellow, ochre, red, umber, green, two blues.
PIGMENT = ["#eae6da", "#e8b21a", "#b5772a", "#a81f1c", "#4a2a1a", "#3f5f2a", "#3f97b5", "#1b2f86"]
PAINT = [mat(f"Oil {i}", c, 0.2, kind="paint", wear=0, dirt=0.12, smudge=0.05, coat=0.7) for i, c in enumerate(PIGMENT)]
box("body", (6.6, 6.6, 0.1), (0, 0, -0.05), tiles(oak, (6.6, 0.55), 0.008, 0, 0.5, 0.1), 0.02)
def lathe(profile, at, m, sides=28, scale=1.0, part="body"):
    v = [(r * scale * math.cos(2 * math.pi * k / sides), r * scale * math.sin(2 * math.pi * k / sides), z * scale) for r, z in profile for k in range(sides)]
    f = [(a * sides + k, a * sides + (k + 1) % sides, (a + 1) * sides + (k + 1) % sides, (a + 1) * sides + k) for a in range(len(profile) - 1) for k in range(sides)]
    o = mesh(part, v, f); o.location = at; return put(o, part, m)
# Clay: balls pressed along a path, melted into one skin, then pushed about by a thumb.
from mathutils import noise as nz
bm_ = bmesh.new(); bmesh.ops.create_icosphere(bm_, subdivisions=2, radius=1); BEAD = ([tuple(v.co) for v in bm_.verts], [tuple(v.index for v in f.verts) for f in bm_.faces]); bm_.free()
def clay(part, drops, at, m, voxel=0.0042, lump=0.0024, faces=8000, seed=0.0):
    v = [(x + a * r, y + b * r, z + c * r) for x, y, z, r in drops for a, b, c in BEAD[0]]; n_ = len(BEAD[0])
    o = mesh(part, v, [tuple(i * n_ + k for k in t) for i in range(len(drops)) for t in BEAD[1]]); bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    r = o.modifiers.new("R", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel; q = o.modifiers.new("S", "SMOOTH"); q.factor = 0.5; q.iterations = 12 if part[0] in "wb" else 4
    bpy.ops.object.convert(target="MESH"); low = min(v.co.z for v in o.data.vertices)
    for v in o.data.vertices:
        p = v.co + Vector((seed, seed * 2, 0)); n = v.normal
        v.co += n * (lump * 1.5 * nz.noise(p * 11) + lump * 0.4 * nz.noise(p * 26)); v.co.z = max(v.co.z, low + 0.006)
    if len(o.data.polygons) * 2 > faces: d = o.modifiers.new("D", "DECIMATE"); d.ratio = faces / (len(o.data.polygons) * 2); bpy.ops.object.convert(target="MESH")
    o.location = at; put(o, part, m, smooth=False)
    for p in o.data.polygons: p.use_smooth = True
    return o
rnd = random.Random(8)
def rope(points, r0, r1=None, n=26):
    """A roll of clay through some points, never quite even."""
    r1 = r0 if r1 is None else r1; out = []; q = [points[0]] + list(points) + [points[-1]]
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for k in range(n):
            u = k / n; p = [0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3) for j in range(3)]; t = (i - 1 + u) / (len(q) - 3); out.append((*p, (r0 + (r1 - r0) * t) * rnd.uniform(0.95, 1.05)))
    return out + [(*points[-1], r1)]
def ring(z, R, r, n=34):
    a0 = rnd.uniform(0, 6); tilt = rnd.uniform(-0.006, 0.006); return [(R * w * math.cos(a), R * w * math.sin(a), z + tilt * math.cos(a - a0), r * rnd.uniform(0.94, 1.06)) for a in [math.tau * k / n for k in range(n)] for w in [1 + 0.05 * math.sin(2 * a + a0)]]
def core(z0, z1, r0, r1, n=14): return [(0, 0, z0 + (z1 - z0) * k / n, r0 + (r1 - r0) * k / n) for k in range(n + 1)]
# Each shape follows the photograph of the real set (craft-chess-set): what the camera hid is a guess.
def at_(f): c, q = math.cos(f), math.sin(f); return lambda y, x, z: (y * c - x * q, y * q + x * c, z) # y forward, x to the side
def legs(top, R, r0, r1, n, turn=0.35, a0=0.3): return [d for k in range(n) for a in [math.tau * k / n + a0] for d in rope([(math.cos(a) * r0, math.sin(a) * r0, top), (math.cos(a + turn * 0.4) * (r0 + (R - r0) * 0.42), math.sin(a + turn * 0.4) * (r0 + (R - r0) * 0.42), top * 0.5), (math.cos(a + turn) * R, math.sin(a + turn) * R, 0.024)], r1 * 0.85, r1 * 1.1, 16)]
def pawn(f): # a dish with a thick rolled rim, a cone, a collar, a ball
    return ring(0.026, 0.07, 0.026) + ring(0.058, 0.073, 0.02) + core(0.02, 0.15, 0.066, 0.026) + ring(0.135, 0.036, 0.019) + ring(0.152, 0.03, 0.014) + [(0.002, 0, 0.196, 0.033), (0.002, 0.001, 0.216, 0.026)]
def rook(f): # legs that lean together, knotted at the waist, and fingers above
    out = ring(0.024, 0.078, 0.024) + ring(0.062, 0.062, 0.022) + ring(0.098, 0.052, 0.02) + core(0.02, 0.2, 0.052, 0.024) + legs(0.235, 0.086, 0.02, 0.019, 5) + ring(0.225, 0.03, 0.016)
    for k, (z, w) in enumerate(((0.4, 0.05), (0.36, 0.044), (0.385, 0.048), (0.35, 0.042))): a = math.tau * k / 4 + 0.5; out += rope([(0.014 * math.cos(a), 0.014 * math.sin(a), 0.22), (0.026 * math.cos(a), 0.026 * math.sin(a), 0.3), (w * math.cos(a), w * math.sin(a), z)], 0.022, 0.012, 14) + [(0.033 * math.cos(a), 0.033 * math.sin(a), 0.29, 0.02)]
    return out
def knight(f): # fingers of clay rising like a flame out of a coiled bowl
    P_ = at_(f); out = ring(0.028, 0.07, 0.028) + ring(0.072, 0.066, 0.024) + core(0.02, 0.13, 0.066, 0.05) + ring(0.122, 0.08, 0.026)
    for y, x, z, r in ((-0.03, 0, 0.375, 0.03), (0.006, 0.014, 0.33, 0.028), (0.034, -0.008, 0.28, 0.026), (-0.006, -0.026, 0.29, 0.024)): out += rope([P_(y * 0.6, x * 0.6, 0.12), P_(y, x, 0.2), P_(y * 1.35, x * 1.3, z)], r, 0.011, 16)
    return out
def bishop(f): # a mound, a thin body, a great arched crest over it and a trunk that bends back along the base
    P_ = at_(f); out = core(0.02, 0.17, 0.088, 0.05) + ring(0.024, 0.076, 0.024)
    out += rope([P_(-0.07, 0, 0.12), P_(-0.104, 0, 0.215), P_(-0.085, 0, 0.315), P_(-0.02, 0, 0.365), P_(0.052, 0, 0.335), P_(0.1, 0, 0.255)], 0.029, 0.021, 16)
    for y, z, r in ((-0.06, 0.2, 0.03), (-0.05, 0.25, 0.032), (-0.03, 0.29, 0.03), (0.01, 0.295, 0.028), (0.04, 0.27, 0.026), (0, 0.24, 0.032), (-0.02, 0.2, 0.034), (0.03, 0.215, 0.024), (0.062, 0.245, 0.02)): out.append((*P_(y, 0, z), r))
    return out + rope([P_(0.094, 0, 0.25), P_(0.078, 0.004, 0.205), P_(0.084, 0.01, 0.165), P_(0.03, 0.04, 0.162), P_(-0.04, 0.048, 0.15)], 0.019, 0.016, 12)
def queen(f): # a wrapped body, three ruffles at the neck, a square head with curled horns
    P_ = at_(f); out = core(0.02, 0.34, 0.07, 0.036, 20) + ring(0.028, 0.076, 0.028) + ring(0.082, 0.07, 0.024) + rope([(0.075 * math.cos(a), 0.075 * math.sin(a), 0.05 + a * 0.022) for a in (0, 1, 2, 3, 4, 5)], 0.021, 0.018, 10)
    for z, R in ((0.248, 0.058), (0.282, 0.066), (0.318, 0.06)): out += ring(z, R, 0.02)
    out += [(*P_(y, x, z), 0.026) for y in (-0.016, 0.018) for x in (-0.02, 0.02) for z in (0.365, 0.4, 0.43)] + [(*P_(0.0, x, 0.455), 0.017) for x in (-0.03, -0.01, 0.01, 0.03)]
    for x in (-1, 1): out += rope([P_(0.008, 0.03 * x, 0.44), P_(0.02, 0.066 * x, 0.445), P_(0.034, 0.07 * x, 0.4), P_(0.044, 0.05 * x, 0.365)], 0.016, 0.012, 12)
    return out + rope([P_(0.04, 0, 0.4), P_(0.056, 0, 0.365)], 0.014, 0.011, 8)
def king(f): # legs splayed over a coiled foot, a drum of a head between two rolls, a bent pointed hat
    out = ring(0.026, 0.076, 0.026) + ring(0.07, 0.066, 0.022) + ring(0.108, 0.056, 0.02) + core(0.02, 0.33, 0.05, 0.028, 18) + legs(0.335, 0.09, 0.026, 0.02, 5) + ring(0.342, 0.042, 0.02) + core(0.35, 0.44, 0.04, 0.041, 8)
    return out + ring(0.452, 0.05, 0.019) + rope([(0, 0, 0.455), (0, 0, 0.5), (0.004, 0.002, 0.55), (0.016, 0.004, 0.61)], 0.043, 0.009, 14)
# Board, turned on the table, a game under way.
S = 0.27; B = Matrix.Translation((-0.25, -0.75, 0)) @ Matrix.Rotation(0.5, 4, "Z"); ang = 0.5
def P(i, j, z=0.1): p = B @ Vector(((i - 3.5) * S, (j - 3.5) * S, z)); return (p.x, p.y, p.z)
box("body", (8 * S + 0.24, 8 * S + 0.24, 0.09), tuple(B @ Vector((0, 0, 0.045))), whitep, 0.012, 3, (0, 0, ang))
def square(i, j): # painted by hand, so no edge is quite straight
    n = 7; e = S / 2; rim = [(-e + S * k / n, -e) for k in range(n)] + [(e, -e + S * k / n) for k in range(n)] + [(e - S * k / n, e) for k in range(n)] + [(-e, e - S * k / n) for k in range(n)]
    v = [(x + 0.0035 * nz.noise(Vector((x * 14 + i * 3, y * 14 + j * 5, 1))), y + 0.0035 * nz.noise(Vector((x * 14 + i * 3, y * 14 + j * 5, 7))), 0) for x, y in rim]
    o = mesh("body", v + [(0, 0, 0)], [(k, (k + 1) % len(v), len(v)) for k in range(len(v))]); o.location = P(i, j, 0.0915); o.rotation_euler = (0, 0, ang); put(o, "body", bluep, smooth=False)
for i in range(8):
    for j in range(8):
        if (i + j) % 2 == 0: square(i, j)
# One of each piece. The page sets up the game, so each is lit alone, on a square of its own.
pivots = {}
for c_, m, rows, f in (("w", white, (0, 2), 1), ("b", blue, (5, 7), -1)):
    for k, (letter_, kind) in enumerate((("p", pawn), ("r", rook), ("n", knight), ("b", bishop), ("q", queen), ("k", king))):
        at = P(k % 3 * 3, rows[k // 3], 0.0915); pivots[c_ + letter_] = at
        clay(c_ + letter_, [(x * 1.2, y * 1.2, z * 1.14, r * 1.2) for x, y, z, r in kind(ang + f * math.pi / 2)], at, m, faces=7000 if letter_ == "p" else 13000, seed=k * 1.7 + (4 if c_ == "b" else 0))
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
cyl("body", 0.15, 0.34, (1.2, 0.3, 0.17), glass, sides=40, bevel=0.015)
for k in range(8):
    a = k * 0.8; d = Vector((math.cos(a) * 0.2, math.sin(a) * 0.2, 1)).normalized(); p = Vector((1.2 + math.cos(a) * 0.05, 0.3 + math.sin(a) * 0.05, 0.3)); L = random.uniform(0.45, 0.66)
    tube("body", [p, p + d * L], 0.012, random.choice([beech, dark, oak]), 8); tube("body", [p + d * L, p + d * (L + 0.07)], 0.016, brass, 8); tube("body", [p + d * (L + 0.07), p + d * (L + 0.15)], 0.018, hairs, 8)
# A kidney of beech with a hole for the thumb. Paint is squeezed out in short coils that end in a peak.
pc = Vector((1.98, -0.82, 0.0)); turn = Matrix.Rotation(0.2, 4, "Z")
cu = bpy.data.curves.new("palette", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = 0.011; cu.bevel_depth = 0.006; cu.bevel_resolution = 3
for pts in ([(-0.62, -0.02), (-0.56, 0.3), (-0.26, 0.44), (0.1, 0.43), (0.44, 0.35), (0.64, 0.1), (0.58, -0.2), (0.34, -0.36), (0.1, -0.24), (-0.08, -0.27), (-0.28, -0.4), (-0.52, -0.3)], [(0.36 + 0.062 * math.cos(-a), -0.13 + 0.05 * math.sin(-a)) for a in [math.tau * k / 8 for k in range(8)]]):
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts) - 1); sp.use_cyclic_u = True
    for q, v in zip(sp.bezier_points, pts): q.co = (*v, 0); q.handle_left_type = q.handle_right_type = "AUTO"
cu.resolution_u = 10; pal = bpy.data.objects.new("palette", cu); bpy.context.scene.collection.objects.link(pal); bpy.ops.object.select_all(action="DESELECT"); pal.select_set(True); bpy.context.view_layer.objects.active = pal; bpy.ops.object.convert(target="MESH")
pal.matrix_world = Matrix.Translation(pc + Vector((0, 0, 0.018))) @ turn; put(pal, "palette", beech)
for k, (x, y) in enumerate([(-0.5, -0.12), (-0.5, 0.08), (-0.41, 0.25), (-0.24, 0.35), (-0.05, 0.355), (0.14, 0.34), (0.33, 0.28), (0.48, 0.13)]):
    # Squeezed out, pressed down and dragged a little towards the middle by the last brush.
    q = pc + turn @ Vector((x, y, 0.03)); to = (turn @ Vector((-x, -y, 0))).normalized(); side = Vector((-to.y, to.x, 0)); a0 = rnd.uniform(0, 6); drops = []
    for n in range(7): a = a0 + n * 0.9; R = 0.028 * rnd.uniform(0.5, 1.15); drops.append((R * math.cos(a), R * math.sin(a), 0.006 + 0.0035 * n, rnd.uniform(0.021, 0.031)))
    for w in (-0.016, -0.003, 0.011): L = rnd.uniform(0.07, 0.115); drops += rope([tuple(side * w), tuple(to * L * 0.55 + side * w * 1.2), tuple(to * L + side * w * 1.6)], 0.017, 0.0055, 12)
    drops += rope([(0, 0, 0.026), (0.006, 0.004, 0.047), (0.016, 0.006, 0.054)], 0.015, 0.004, 8)
    clay(f"paint{k}", [(x_, y_, z_, r_) for x_, y_, z_, r_ in drops], tuple(q), PAINT[k], 0.003, 0.003, 3400, k)
# Where colours are mixed. The page paints here.
w_, h_ = 1.3, 0.92; mix = mesh("mix", [tuple(pc + turn @ Vector((x, y, 0.0362))) for x, y in ((-w_ / 2, -h_ / 2), (w_ / 2, -h_ / 2), (w_ / 2, h_ / 2), (-w_ / 2, h_ / 2))], [(0, 1, 2, 3)]); uv = mix.data.uv_layers.new(name="src")
for l, c in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = c
put(mix, "mix", mat("Glass film", "#ffffff", 0.2), smooth=False)
# A blank canvas on a small table easel. The page paints here too.
cw, ch = 1.16, 0.87; cm = Matrix.Translation((2.06, 0.62, 0.56)) @ Matrix.Rotation(-0.12, 4, "Z") @ Matrix.Rotation(-0.24, 4, "X"); primed = mat("Primed canvas", "#e9e4d8", 0.9, grain=0.05, scale=160)
o = box("body", (cw, 0.045, ch), (0, 0, 0), primed, 0.006); o.matrix_world = cm @ Matrix.Translation((0, 0.024, 0))
for a, b, r in (((-0.42, 0.075, -0.56), (-0.1, 0.075, 0.72), 0.024), ((0.42, 0.075, -0.56), (0.1, 0.075, 0.72), 0.024), ((-0.56, -0.005, -0.475), (0.56, -0.005, -0.475), 0.032), ((-0.3, 0.075, 0.1), (0.3, 0.075, 0.1), 0.018)): tube("body", [tuple(cm @ Vector(a)), tuple(cm @ Vector(b))], r, beech, 10)
tube("body", [tuple(cm @ Vector((0, 0.09, 0.62))), (2.16, 1.32, 0.02)], 0.022, beech, 10)
easel = mesh("easel", [tuple(cm @ Vector((x, -0.0035, z))) for x, z in ((-cw / 2, -ch / 2), (cw / 2, -ch / 2), (cw / 2, ch / 2), (-cw / 2, ch / 2))], [(0, 1, 2, 3)]); uv = easel.data.uv_layers.new(name="src")
for l, c in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = c
put(easel, "easel", mat("Glass film 2", "#ffffff", 0.2), smooth=False)
def paint_tube(x, y, a, k):
    """A metal tube: folded flat at the end, round at the neck, with a band of its colour and a dark cap."""
    L = 0.34; N = 28; rows = [(0, 0.062, 0.004), (0.02, 0.062, 0.005), (0.06, 0.06, 0.018), (0.14, 0.055, 0.036), (0.26, 0.05, 0.046), (0.31, 0.048, 0.048), (0.325, 0.03, 0.03), (0.33, 0.02, 0.02)]
    def skin(rs, m, dent=0.004):
        v = [(l, w * math.cos(t) + dent * nz.noise(Vector((l * 20, t, k))), h * math.sin(t) + 0.05 + dent * nz.noise(Vector((l * 18, t + 5, k)))) for l, w, h in rs for t in [math.tau * i / N for i in range(N)]]
        f = [(r * N + i, (r + 1) * N + i, (r + 1) * N + (i + 1) % N, r * N + (i + 1) % N) for r in range(len(rs) - 1) for i in range(N)] + [tuple(range(N - 1, -1, -1))[::-1], tuple((len(rs) - 1) * N + i for i in range(N))][1:]
        o = mesh("body", v, [q[::-1] for q in f]); o.matrix_world = Matrix.Translation((x, y, 0.002)) @ Matrix.Rotation(a, 4, "Z"); put(o, "body", m)
    skin(rows, tube_m); skin([(0.15, 0.0555, 0.0385), (0.21, 0.0535, 0.0435), (0.245, 0.052, 0.0462)], PAINT[k], 0.004); skin([(0.326, 0.028, 0.028), (0.33, 0.03, 0.03), (0.385, 0.027, 0.027), (0.388, 0.024, 0.024)], cap_m, 0)
for k, (x, y, a) in enumerate(((1.62, -0.2, 0.35), (2.02, -0.16, 0.15), (2.42, -0.2, -0.1))): paint_tube(x, y, a, (7, 3, 1)[k])
__import__("kit").surroundings("interior", 0.2, 2.2, "#c3d0ff"); area((-3.6, -2.2, 4.4), (0, 0.1, 0.4), 0.9, 520, "#ffd2a0"); strip = area((3.8, 3.2, 3.4), (0, 0.2, 0.6), 0.5, 300, "#9fbcff"); strip.data.shape = "RECTANGLE"; strip.data.size_y = 4; area((0.5, -3.0, 3.6), (0.15, 1.35, 1.4), 0.5, 46, "#fff0dc", 70)
camera((0.3, -8, 3.0), (0, 0.2, 0.85), 30)
if os.environ.get('CLOSE'): camera(*{'chess': ((-0.6, -3.6, 1.5), (-0.25, -0.75, 0.2), 34), 'palette': ((2.0, -3.2, 1.9), (1.95, -0.1, 0.25), 34)}[os.environ['CLOSE']])
print('STILL modelled', flush=True)
ONES = tuple(pivots)
build("atelier", still=(1200, 900), pivots={**pivots, "mix": tuple(pc), "easel": tuple(cm.translation)}, groups=[(ONES, ("mix", "easel"), None), (None, (*ONES, "mix", "easel"), None)], own_uv=("mix", "easel"), still_hide=("mix", "easel"))
