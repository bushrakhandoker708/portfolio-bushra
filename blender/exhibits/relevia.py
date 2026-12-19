"""Relevia: the drawing on its first page (two friends on a bench, a tree, a low sun and a letter), as a place."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kit import *
from mathutils import noise
start()
grass = mat("Grass", "#47684a", 0.9, grain=0.3, scale=40, vary=0.4); blade = mat("Blade", "#6d9560", 0.75, vary=0.4, scale=6); blade2 = mat("Blade light", "#a9bd74", 0.75)
bark = mat("Bark", "#5d4032", 0.9, grain=0.7, scale=12, vary=0.35, stretch=(5, 5, 0.8)); leaf = mat("Leaf", "#4f8f60", 0.6, vary=0.45, scale=5); heart = mat("Heart of tree", "#254b33", 0.9)
wood = mat("Bench", "#a36f45", 0.55, grain=0.2, scale=16, vary=0.3, stretch=(1, 8, 8)); iron = mat("Iron", "#23262c", 0.45, 0.6)
blue = mat("Blue coat", "#3c62b4", 0.9, grain=0.35, scale=120); pink = mat("Pink coat", "#d06a86", 0.9, grain=0.35, scale=120); skin = mat("Skin", "#c08c68", 0.6); hair = mat("Hair", "#2a1d1b", 0.85, grain=0.5, scale=50); trousers = mat("Trousers", "#2c3448", 0.9, grain=0.2, scale=90)
paper = mat("Paper", "#efdcc0", 0.8, grain=0.06, scale=80); flap = mat("Flap", "#e2c7a2", 0.8, grain=0.06, scale=80); wax = mat("Wax", "#9c3b3f", 0.35); stamp = mat("Stamp", "#b86a55", 0.8)
sun = mat("Sun", "#ffa63c", 0.5, glow=1.5); flower = mat("Flower", "#f4e6cf", 0.7); flower2 = mat("Flower pink", "#e79aac", 0.7); path = mat("Path", "#b39b7c", 0.9, grain=0.4, scale=30, vary=0.2)

def H(x, y): return 0.42 * math.exp(-((x + 0.35) ** 2 + (y - 0.35) ** 2) / 3.4) + 0.07 * noise.noise(Vector((x * 0.9, y * 0.9, 2))) - 0.02 * max(0, x * x + y * y - 4)
N = 90; R = 3.4
v = [(-R + 2 * R * i / N, -R + 2 * R * j / N, 0) for j in range(N + 1) for i in range(N + 1)]; v = [(x, y, H(x, y)) for x, y, _ in v]
put(mesh("body", v, [(j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i) for j in range(N) for i in range(N)]), "body", grass)
# Grass, drawn in tufts as a pencil would.
def tufts(count, m, tall):
    vs, fs = [], []
    for _ in range(count):
        a, q = random.uniform(0, 6.283), R * 0.86 * math.sqrt(random.random()); x, y = q * math.cos(a), q * math.sin(a); z = H(x, y); px = -0.5 + 1.1 * (y + 1.6) * 0.35
        if y < -0.1 and abs(x - 0.55 - 0.35 * math.sin(y * 1.6)) < 0.2: continue
        for _ in range(3):
            t = random.uniform(0, 6.283); h = tall * random.uniform(0.5, 1.2); dx, dy = math.cos(t), math.sin(t); ox, oy = random.uniform(-0.03, 0.03), random.uniform(-0.03, 0.03); i = len(vs)
            vs += [(x + ox - dy * 0.008, y + oy + dx * 0.008, z - 0.01), (x + ox + dy * 0.008, y + oy - dx * 0.008, z - 0.01), (x + ox + dx * h * 0.4, y + oy + dy * h * 0.4, z + h)]; fs.append((i, i + 1, i + 2))
    put(mesh("body", vs, fs), "body", m, smooth=False)
tufts(3000, blade, 0.1); tufts(1100, blade2, 0.14)
# A worn path up to the bench.
vs, fs = [], []
for k in range(30):
    y = -3.0 + 2.95 * k / 29; x = 0.55 + 0.35 * math.sin(y * 1.6); w = 0.17 - 0.03 * k / 29
    for s in (-1, 1): vs.append((x + s * w, y, H(x + s * w, y) + 0.012))
    if k: i = len(vs); fs.append((i - 4, i - 3, i - 1, i - 2))
put(mesh("body", vs, fs), "body", path)
# Tree
tx, ty = -1.15, 0.55; z0 = H(tx, ty)
trunk = [(tx, ty, z0 - 0.1), (tx + 0.04, ty, z0 + 0.5), (tx - 0.02, ty, z0 + 1.0), (tx + 0.06, ty + 0.03, z0 + 1.6)]
for a, b, r, r2 in zip(trunk, trunk[1:], (0.15, 0.115, 0.095), (0.115, 0.095, 0.07)):
    d = Vector(b) - Vector(a); o = cyl("body", r, d.length + 0.04, (Vector(a) + Vector(b)) / 2, bark, sides=18, r2=r2); o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
for dx, dy, dz in ((-0.5, 0.1, 0.5), (0.5, -0.1, 0.55), (0.1, 0.4, 0.6)): tube("body", [(tx, ty, z0 + 1.05), (tx + dx * 0.5, ty + dy * 0.5, z0 + 1.05 + dz * 0.6), (tx + dx, ty + dy, z0 + 1.05 + dz)], 0.04, bark)
for c, r, n in (((0, 0.05, 2.0), (0.74, 0.66, 0.56), 1000), ((-0.48, 0, 1.75), (0.48, 0.46, 0.4), 520), ((0.5, -0.05, 1.78), (0.46, 0.44, 0.38), 480), ((0.1, -0.2, 2.35), (0.45, 0.42, 0.36), 420)): foliage("body", (tx + c[0], ty + c[1], z0 + c[2]), r, leaf, n, 0.12, heart)
# Bench
bx, by = 0.42, 0.42; bz = H(bx, by) + 0.02
for k in range(3): box("body", (1.5, 0.09, 0.035), (bx, by - 0.12 + k * 0.11, bz + 0.36), wood, 0.008)
for k in range(2): box("body", (1.5, 0.03, 0.1), (bx, by + 0.2 + k * 0.025, bz + 0.55 + k * 0.15), wood, 0.008, rot=(-0.16, 0, 0))
for s in (-0.62, 0.62):
    tube("body", [(bx + s, by - 0.17, bz - 0.06), (bx + s, by - 0.15, bz + 0.34), (bx + s, by + 0.14, bz + 0.34), (bx + s, by + 0.25, bz + 0.78)], 0.018, iron); tube("body", [(bx + s, by + 0.14, bz + 0.34), (bx + s, by + 0.2, bz - 0.06)], 0.018, iron)
# Two friends, seen from a little in front; one leans on the other.
def friend(x, coat, lean, arm):
    z = bz + 0.39; y = by - 0.02
    for k in range(9):
        t = k / 8; ball("body", 0.155 - 0.05 * t + 0.02 * math.sin(t * 3), (x + lean * t * 0.3, y + 0.04 * t, z + 0.06 + 0.4 * t), coat, (1, 0.8, 1), 3)
    hx, hy, hz = x + lean * 0.42, y - 0.005, z + 0.64
    cyl("body", 0.045, 0.1, (x + lean * 0.35, y + 0.03, z + 0.5), skin, sides=16); ball("body", 0.115, (hx, hy, hz), skin, (0.95, 1, 1.08)); ball("body", 0.13, (hx, hy + 0.035, hz + 0.03), hair, (1, 1, 1.02))
    for k in range(34):
        u = 1 - 1.15 * (k + 0.5) / 34; a = k * 2.4; q = math.sqrt(max(0, 1 - u * u)); p = Vector((q * math.cos(a), q * math.sin(a), u))
        if p.y < -0.45 and p.z < 0.5: continue
        ball("body", random.uniform(0.032, 0.05), (hx + p.x * 0.13, hy + 0.03 + p.y * 0.13, hz + 0.03 + p.z * 0.14), hair, sub=2)
    for s in (-1, 1):
        kx = x + s * 0.08; tube("body", [(kx, y, z + 0.04), (kx, y - 0.3, z + 0.05), (kx + s * 0.01, y - 0.34, z - 0.02), (kx + s * 0.01, y - 0.3, bz + 0.05)], 0.058, trousers, 16); ball("body", 0.06, (kx + s * 0.01, y - 0.35, bz + 0.03), iron, (0.8, 1.5, 0.7))
    far = -arm
    tube("body", [(x + lean * 0.2 + far * 0.13, y, z + 0.39), (x + far * 0.2, y - 0.08, z + 0.2), (x + far * 0.07, y - 0.22, z + 0.11)], 0.046, coat, 16); ball("body", 0.045, (x + far * 0.06, y - 0.24, z + 0.1), skin)
    if arm > 0: tube("body", [(x + arm * 0.12, y + 0.04, z + 0.4), (x + 0.32, y + 0.13, z + 0.43), (x + 0.5, y + 0.07, z + 0.33)], 0.046, coat, 16); ball("body", 0.045, (x + 0.52, y + 0.05, z + 0.31), skin)
    else: tube("body", [(x - 0.13, y, z + 0.39), (x - 0.19, y - 0.07, z + 0.2), (x - 0.06, y - 0.22, z + 0.11)], 0.046, coat, 16)
friend(0.22, blue, 0.02, 1); friend(0.6, pink, -0.2, -1)
# The low sun, and the letter that opens the app.
ball("sun", 0.36, (1.5, 2.1, 1.72), sun, sub=4)
for k in range(12):
    a = k * math.pi / 6 + 0.1; l = 0.2 if k % 2 else 0.3; c = Vector((1.5, 2.1, 1.72)); d = Vector((math.cos(a), 0, math.sin(a))); tube("sun", [c + d * 0.47, c + d * (0.47 + l)], 0.02, sun, 8)
e = Matrix.Translation((-0.35, -1.15, H(-0.35, -1.15) + 0.34)) @ Matrix.Rotation(0.22, 4, "Z") @ Matrix.Rotation(0.95, 4, "X")
def lay(o): o.matrix_world = e @ o.matrix_world; return o
bpy.context.view_layer.update()
for o in (box("letter", (0.95, 0.62, 0.02), (0, 0, 0), paper, 0.006), put(mesh("letter", [(-0.46, 0.3, 0.014), (0.46, 0.3, 0.014), (0, -0.06, 0.026)], [(0, 2, 1)]), "letter", flap, smooth=False), cyl("letter", 0.07, 0.022, (0, -0.05, 0.034), wax, bevel=0.008), box("letter", (0.12, 0.15, 0.004), (0.37, 0.2, 0.02), stamp, 0.001)):
    bpy.context.view_layer.update(); lay(o)
for k in range(70):
    a, q = random.uniform(0, 6.283), R * 0.8 * math.sqrt(random.random()); x, y = q * math.cos(a), q * math.sin(a)
    if abs(x - 0.55 - 0.35 * math.sin(y * 1.6)) < 0.25 and y < 0 or math.hypot(x - bx, y - by) < 0.7: continue
    z = H(x, y); h = random.uniform(0.1, 0.18); ball("body", random.uniform(0.016, 0.028), (x, y, z + h), random.choice([flower, flower2]), (1, 1, 0.6), 1); tube("body", [(x, y, z), (x, y, z + h)], 0.004, blade, 4)
lamp((1.35, 1.6, 1.7), 170, "#ffb35e", 0.35)
area((4.5, 3.5, 3.2), (0, 0, 0.8), 1.6, 820, "#ffb069"); area((-4, -5, 5), (0, 0, 0.8), 4, 420, "#a9b8ff"); area((-5, 2.5, 3), (-1, 0.4, 1.8), 2, 180, "#c8b8ff")
b = bpy.context.scene.world.node_tree.nodes["Background"]; b.inputs[0].default_value = rgb("#26305a"); b.inputs[1].default_value = 0.5
camera((0.2, -8.2, 2.1), (0, 0, 1.12), 29)
build("relevia", {"letter": (-0.35, -1.15, 0.45)}, still=(1200, 900))
