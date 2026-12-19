"""The realistic versions of the exhibits, for the homepage. The first versions and their .blend files stay as they are.

  bash blender/run_real.sh [--preview] <exhibit>     runs exhibits/real_<exhibit>.py, or exhibits/<exhibit>.py with the materials below

What makes these look photographed:
  light      photographed surroundings (the CC0 HDRIs that ship with Blender) and small, hot practical lamps
  surfaces   rounded edges, worn edges, dirt in the corners, scratches and smudges, and no two pieces quite alike
  the web    a 4096 px bake, plus the surface's direction, roughness and metal, so that highlights move with the eye
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import *

KINDS = {"wood": ("teak", "board", "oak", "beech", "desk", "wood", "walnut", "pencil", "shelf", "bench"), "cloth": ("fabric", "linen", "awning", "rug", "cushion", "velvet", "cream", "rust"),
         "paper": ("paper", "card", "label", "page", "map", "envelope", "parcel", "tape", "portfolio"), "leaf": ("leaf", "grass", "moss"), "stone": ("stone", "street", "concrete", "render", "plaster", "brick", "clay pot", "soil", "bark", "path"), "ceramic": ("clay", "glaze", "jar", "pot")}
def kind_of(name, metal):
    if metal > 0.5: return "metal"
    low = name.lower()
    for k, words in KINDS.items():
        if any(w in low for w in words): return k
    return "paint"

HDRI = os.path.join(bpy.utils.system_resource("DATAFILES"), "studiolights", "world")
def surroundings(name="interior", strength=0.6, turn=0.0, tint="#ffffff"):
    w = bpy.context.scene.world; n, l = w.node_tree.nodes, w.node_tree.links; b = n["Background"]
    t = n.new("ShaderNodeTexEnvironment"); t.image = bpy.data.images.load(f"{HDRI}/{name}.exr")
    co = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, turn)
    mix = n.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs["Factor"].default_value = 1; mix.inputs[7].default_value = rgb(tint)
    l.new(co.outputs["Generated"], mp.inputs[0]); l.new(mp.outputs[0], t.inputs[0]); l.new(t.outputs[0], mix.inputs[6]); l.new(mix.outputs[2], b.inputs[0]); b.inputs[1].default_value = strength

def mat(name, colour, rough=0.6, metal=0.0, glow=0.0, grain=0.0, scale=30.0, vary=0.0, stretch=(1, 1, 1), image=None, smudge=0.12, kind=None, wear=None, dirt=None, edge=0.006, sheen=None, coat=0.0, through=0.0, speck=0.0):
    if name in bpy.data.materials: return bpy.data.materials[name]
    k = kind or kind_of(name, metal)
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]
    m["rough"], m["metal"] = rough, metal
    def node(t, links=None, **v):
        x = n.new("ShaderNode" + t)
        for a, q in v.items():
            if a[0] == "_": x.inputs[a[1:].replace("_", " ")].default_value = q
            else: setattr(x, a, q)
        for a, s in (links or {}).items(): l.new(s, x.inputs[a])
        return x
    def math_(op, a, c=None, clamp=False):
        x = node("Math", operation=op, use_clamp=clamp)
        for i, v in enumerate((a, c)):
            if v is None: continue
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: l.new(v, x.inputs[i])
        return x.outputs[0]
    def rng(v, a, c, d, e): return node("MapRange", {"Value": v}, _From_Min=a, _From_Max=c, _To_Min=d, _To_Max=e).outputs[0]
    def blend(fac, a, c, mode="MIX"):
        x = node("Mix", data_type="RGBA", blend_type=mode)
        for i, v in ((0, fac), (6, a), (7, c)):
            if hasattr(v, "node"): l.new(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[2]
    if glow:
        b.inputs["Base Color"].default_value = rgb(colour); b.inputs["Emission Color"].default_value = rgb(colour); b.inputs["Emission Strength"].default_value = glow; return m
    co = node("TexCoord").outputs["Object"]
    def noise(s, detail=6, r=0.6, st=(1, 1, 1), warp=0.0):
        mp = node("Mapping", {"Vector": co}, _Scale=st); x = node("TexNoise", {"Vector": mp.outputs[0]}, _Scale=s, _Detail=detail, _Roughness=r, _Distortion=warp); return x.outputs[0]
    base = rgb(colour); dim = lambda f: tuple(min(1, c * f) for c in base[:3]) + (1,)
    broad = noise(1.7, 8, 0.66); fine = noise(scale * 2.6, 5, 0.65, stretch)
    piece = node("NewGeometry").outputs["Random Per Island"]
    col = None; height = None
    if image:
        t = node("TexImage"); t.image = bpy.data.images.load(image); u = node("UVMap", uv_map="src"); l.new(u.outputs[0], t.inputs[0]); col = t.outputs[0]
    if k == "wood":
        # Long fibres, rings that wander, and open pores.
        st = tuple(0.16 if s == max(stretch) and max(stretch) > 1 else 1.0 for s in stretch) if max(stretch) > 1 else (1, 1, 0.16)
        st = tuple(1.0 if s == max(stretch) else 0.13 for s in stretch) if max(stretch) > 1 else (1, 1, 0.13)
        rings = noise(5.5, 9, 0.62, st, 1.6); pores = noise(85, 3, 0.5, tuple(q if q == 1 else 0.05 for q in st))
        col = blend(rng(rings, 0.34, 0.66, 0, 1), dim(0.42), dim(1.25)); col = blend(rng(pores, 0.56, 0.72, 0, 0.55), col, dim(0.22))
        height = math_("ADD", math_("MULTIPLY", rings, 0.35), math_("MULTIPLY", pores, -0.5)); bump = 0.22
    elif k == "cloth":
        # Over and under: two sets of threads, and the soft unevenness of something folded by hand.
        sc = 210; a_ = node("TexWave", {"Vector": co}, _Scale=sc, _Distortion=1.2, _Detail=1, bands_direction="X").outputs[1]; c_ = node("TexWave", {"Vector": co}, _Scale=sc, _Distortion=1.2, _Detail=1, bands_direction="Z").outputs[1]
        weave = math_("MAXIMUM", a_, c_); soft = noise(7, 5, 0.55, warp=0.6)
        col = blend(rng(noise(60, 4), 0.3, 0.7, 0, 1), dim(0.72), dim(1.12)); height = math_("ADD", math_("MULTIPLY", weave, 0.08), math_("MULTIPLY", soft, 1.0)); bump = 0.42
        b.inputs["Sheen Weight"].default_value = 0.35 if sheen is None else sheen; b.inputs["Sheen Roughness"].default_value = 0.45; rough = max(rough, 0.82)
    elif k == "paper":
        fibre = noise(95, 6, 0.7, (1, 1, 0.5)); col = col or blend(rng(fibre, 0.3, 0.7, 0, 1), dim(0.84), dim(1.06)); height = math_("ADD", math_("MULTIPLY", fibre, 0.25), math_("MULTIPLY", noise(4.5, 4), 0.8)); bump = 0.12
    elif k == "stone":
        big = noise(scale * 0.22, 9, 0.7); col = blend(rng(big, 0.3, 0.7, 0, 1), dim(0.6), dim(1.22)); col = blend(rng(fine, 0.58, 0.75, 0, 0.5), col, dim(0.35))
        height = math_("ADD", math_("MULTIPLY", big, 0.6), math_("MULTIPLY", fine, 0.5)); bump = 0.5
    elif k == "leaf":
        col = blend(piece, dim(0.45), dim(1.45)); b.inputs["Subsurface Weight"].default_value = 0.15; height = fine; bump = 0.15; rough = min(rough, 0.5)
    elif k == "ceramic":
        # Worked by hand and glazed: the surface wanders, the glaze thins over edges and pools in the hollows.
        hand = noise(9, 4, 0.5); col = blend(rng(noise(26, 8, 0.7), 0.3, 0.7, 0, 1), dim(0.82), dim(1.08)); height = math_("ADD", hand, math_("MULTIPLY", noise(70, 4), 0.12)); bump = 0.16
        b.inputs["Coat Weight"].default_value = max(coat, 0.55); b.inputs["Coat Roughness"].default_value = 0.16; b.inputs["Subsurface Weight"].default_value = 0.1
    elif k == "metal":
        hair = noise(130, 3, 0.6, (1, 1, 0.02) if stretch == (1, 1, 1) else stretch); col = blend(rng(broad, 0.3, 0.7, 0, 1), dim(0.82), dim(1.08)); height = math_("ADD", math_("MULTIPLY", hair, 0.25), math_("MULTIPLY", noise(3.2, 3), 0.5)); bump = 0.05
    else:
        brush = noise(26, 5, 0.6, (1, 1, 0.12)); col = col or blend(rng(broad, 0.3, 0.7, 0, 1), dim(0.78), dim(1.12)); height = math_("ADD", math_("MULTIPLY", brush, 0.5), math_("MULTIPLY", noise(5, 4), 0.6)); bump = 0.1
    # No two pieces came out of the same tin.
    if not image and k != "leaf": col = blend(1.0, col, node("CombineColor", {0: rng(piece, 0, 1, 0.86, 1.1), 1: rng(piece, 0, 1, 0.87, 1.08), 2: rng(piece, 0, 1, 0.88, 1.06)}).outputs[0], "MULTIPLY")
    # Painted clay: the brush leaves streaks, thin places let the clay show, and specks of dark stay in the paint.
    if speck:
        col = blend(rng(noise(38, 5, 0.7, (1, 0.16, 0.3), 0.7), 0.36, 0.66, 0, 1), col, blend(1.0, col, (0.72, 0.76, 0.8, 1), "MULTIPLY")); col = blend(rng(noise(17, 6, 0.72), 0.6, 0.74, 0, 0.4), col, dim(1.35))
        col = blend(rng(noise(52, 2, 0.5), 0.735, 0.765, 0, speck), col, rgb("#1d1c1b"))
        height = math_("ADD", height, math_("MULTIPLY", noise(46, 4, 0.6, (1, 0.2, 0.3), 0.5), 0.5)); bump = 0.34
    # Edges catch on things and lose their paint; corners collect dust and dark.
    round_ = node("Bevel", samples=6, _Radius=edge)
    geo = node("NewGeometry"); dotp = node("VectorMath", {0: round_.outputs[0], 1: geo.outputs["Normal"]}, operation="DOT_PRODUCT").outputs["Value"]
    w = {"paint": 0.75, "metal": 0.6, "wood": 0.5, "ceramic": 0.22, "stone": 0.3, "paper": 0.35}.get(k, 0) if wear is None else wear
    if w and not image:
        rub = math_("MULTIPLY", rng(dotp, 0.995, 0.86, 0, 1), rng(noise(11, 8, 0.75), 0.44, 0.6, 0, w)); bare = {"paint": rgb("#8d7a62"), "metal": tuple(min(1, c * 1.9 + 0.1) for c in base[:3]) + (1,)}.get(k, dim(1.6))
        col = blend(rub, col, bare)
    d = {"paint": 0.65, "stone": 0.7, "wood": 0.6, "metal": 0.5, "paper": 0.3, "cloth": 0.35, "ceramic": 0.3}.get(k, 0.3) if dirt is None else dirt
    if d:
        ao = node("AmbientOcclusion", samples=8, _Distance=0.14).outputs["AO"]; grime = math_("MULTIPLY", rng(ao, 0.75, 0.15, 0, 1), rng(noise(8, 8, 0.7), 0.3, 0.62, 0.25, d)); col = blend(grime, col, rgb("#17120d"))
    l.new(col, b.inputs["Base Color"])
    # Fingers, cloths and weather: roughness is never one number.
    scr = noise(34, 2, 0.5, (0.04, 1, 1), 0.4); lo, hi = max(0.05, rough - smudge * 1.3), min(1, rough + smudge * 1.3)
    r_ = rng(broad, 0.32, 0.68, lo, hi); r_ = math_("ADD", r_, rng(scr, 0.6, 0.7, 0, 0.14 if k in ("metal", "paint", "ceramic", "wood") else 0), True); l.new(r_, b.inputs["Roughness"])
    b.inputs["Metallic"].default_value = metal
    if coat: b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.12
    if through: b.inputs["Transmission Weight"].default_value = through
    bp = node("Bump", {"Height": height, "Normal": round_.outputs[0]}, _Strength=min(1, bump + grain * 0.6), _Distance=0.01); l.new(bp.outputs[0], b.inputs["Normal"])
    return m

def foliage(part, centre, reach, material, count=420, leaf=0.1, core=None):
    """Living growth, not a clipped ball: small curled leaves in uneven clumps, with gaps that let the dark show."""
    from mathutils import noise as nz
    v, f = [], []; c = Vector(centre); leaf *= 0.62; count = int(count * 2.4); i = 0
    for k in range(count):
        u = 1 - 2 * (k + 0.5) / count; a = k * 2.39996; q = math.sqrt(1 - u * u); d = Vector((q * math.cos(a), q * math.sin(a), u))
        lump = nz.noise(d * 2.4 + c); r = 0.82 + 0.34 * lump - 0.42 * random.random() ** 2.2
        at = c + Vector((d.x * reach[0], d.y * reach[1], d.z * reach[2])) * r
        out = (d * 0.7 + Vector([random.uniform(-0.8, 0.8) for _ in range(3)]) + Vector((0, 0, 0.15))).normalized(); side = out.cross(Vector((random.uniform(-1, 1), random.uniform(-1, 1), 1))).normalized(); up = side.cross(out); L = leaf * random.uniform(0.6, 1.35); W = 0.24 * L
        v += [at, at + out * L * 0.3 + side * W + up * L * 0.08, at + out * L * 0.33, at + out * L * 0.3 - side * W + up * L * 0.08, at + out * L * 0.7 + side * W * 0.8 - up * L * 0.02, at + out * L * 0.7 - up * L * 0.1, at + out * L * 0.7 - side * W * 0.8 - up * L * 0.02, at + out * L - up * L * 0.28]
        f += [(i, i + 1, i + 2), (i, i + 2, i + 3), (i + 1, i + 4, i + 5, i + 2), (i + 2, i + 5, i + 6, i + 3), (i + 4, i + 7, i + 5), (i + 5, i + 7, i + 6)]; i += 8
    return put(mesh(part, v, f), part, material, smooth=False)

def studio(scale=1.0, mood="night", key=(-5, -4.5, 6.5), power=1.0):
    """One soft window and the photographed room around it. Deeper shadow than before."""
    k = scale; place, strength, tint, warm = {"lamplight": ("interior", 0.16, "#b7c6ff", "#ffd6a8"), "night": ("night", 0.5, "#c4d2ff", "#ffe2c4"), "steel": ("studio", 0.22, "#dfeaff", "#f2f5ff"), "evening": ("courtyard", 0.16, "#9fb4e8", "#ffcf9c"), "day": ("courtyard", 0.8, "#ffffff", "#fff0dc")}[mood]
    surroundings(place, strength, 1.2, tint)
    area(tuple(v * k for v in key), (0, 0, k), 1.8 * k, 1500 * k * k * power, warm); strip = area((3.5 * k, 5.5 * k, 5.5 * k), (0, 0, k), 0.6 * k, 900 * k * k * power, "#b9ccff"); strip.data.shape = "RECTANGLE"; strip.data.size_y = 6 * k

def build(name, *a, **v):
    v["size"] = 4096; v["samples"] = v.get("samples") or 260; v["surface"] = True
    s = bpy.context.scene; s.view_settings.look = "AgX - High Contrast"
    return kit_build(f"{name}-real", *a, **v)

kit_build = kit.build
for f_ in (mat, foliage, studio, build): setattr(kit, f_.__name__, f_)
kit.surroundings = surroundings

if __name__ == "__main__":
    which = sys.argv[sys.argv.index("--") + 1]
    here = os.path.dirname(os.path.abspath(__file__)); path = f"{here}/exhibits/real_{which}.py"
    if not os.path.exists(path): path = f"{here}/exhibits/{which}.py"
    exec(compile(open(path, encoding="utf8").read(), path, "exec"), {"__file__": path, "__name__": "exhibit"})
