"""Shared build steps for the portfolio's 3D exhibits (Blender 5.2, run headless).

Each exhibit script models with the helpers here, then calls build(), which
  1. saves the editable scene to blender/source/<name>.blend
  2. renders a still with Cycles, used as the poster and fallback
  3. joins the pieces of every moving part, unwraps them into one atlas and bakes
     Cycles lighting into it, so the browser shows path-traced light for the cost
     of one texture lookup
  4. exports blender/renders/<name>.glb, which scripts/pack-models.mjs compresses

Front is -Y, up is +Z, as in Blender; glTF export turns that into +Z front, +Y up.
"""
import json, math, os, random, sys, time
import bpy, bmesh
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.abspath(__file__))
DRAFT = "--draft" in sys.argv
PREVIEW = "--preview" in sys.argv  # still only
random.seed(4)

def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            for d in prefs.devices: d.use = d.type != "CPU"
            s.cycles.device = "GPU"
            break
        except TypeError:
            continue
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    w = bpy.data.worlds.new("World"); s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.065, 0.12, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.8
    return s

def rgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1,)

def mat(name, colour, rough=0.6, metal=0.0, glow=0.0, grain=0.0, scale=30.0, vary=0.0, stretch=(1, 1, 1), image=None, smudge=0.12):
    """A physically based material. grain = bump height, vary = colour variation."""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(colour)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if glow:
        b.inputs["Emission Color"].default_value = rgb(colour)
        b.inputs["Emission Strength"].default_value = glow
    if image:
        t = n.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(image)
        u = n.new("ShaderNodeUVMap"); u.uv_map = "src"
        l.new(u.outputs[0], t.inputs[0]); l.new(t.outputs[0], b.inputs["Base Color"])
        if glow: l.new(t.outputs[0], b.inputs["Emission Color"])
    # Nothing handled every day is evenly polished: broad smudges in the roughness, and finer dust over them.
    if smudge and not glow:
        co = n.new("ShaderNodeTexCoord"); a = n.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = 2.3; a.inputs["Detail"].default_value = 9; a.inputs["Roughness"].default_value = 0.68
        rr = n.new("ShaderNodeMapRange"); rr.inputs["From Min"].default_value = 0.32; rr.inputs["From Max"].default_value = 0.68
        rr.inputs["To Min"].default_value = max(0.04, rough - smudge); rr.inputs["To Max"].default_value = min(1, rough + smudge)
        l.new(co.outputs["Object"], a.inputs["Vector"]); l.new(a.outputs[0], rr.inputs["Value"]); l.new(rr.outputs["Result"], b.inputs["Roughness"])
    if grain or vary:
        co = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch
        noise = n.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = scale; noise.inputs["Detail"].default_value = 6
        l.new(co.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], noise.inputs["Vector"])
        if grain:
            bump = n.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = grain; bump.inputs["Distance"].default_value = 0.02
            l.new(noise.outputs[0], bump.inputs["Height"]); l.new(bump.outputs[0], b.inputs["Normal"])
        if vary:
            ramp = n.new("ShaderNodeValToRGB"); c = rgb(colour)
            ramp.color_ramp.elements[0].position = 0.3; ramp.color_ramp.elements[1].position = 0.72
            ramp.color_ramp.elements[0].color = tuple(v * (1 - vary) for v in c[:3]) + (1,)
            ramp.color_ramp.elements[1].color = tuple(min(1, v * (1 + vary * 0.6)) for v in c[:3]) + (1,)
            l.new(noise.outputs[0], ramp.inputs[0]); l.new(ramp.outputs[0], b.inputs["Base Color"])
    return m

def put(obj, part, material, bevel=0, seg=2, smooth=True):
    if obj.name not in bpy.context.scene.collection.objects and not obj.users_collection: bpy.context.scene.collection.objects.link(obj)
    obj["part"] = part
    if material: obj.data.materials.clear(); obj.data.materials.append(material)
    if bevel:
        b = obj.modifiers.new("Bevel", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"; b.harden_normals = True
    if smooth and obj.type == "MESH":
        for p in obj.data.polygons: p.use_smooth = True
        if not bevel:
            bpy.context.view_layer.objects.active = obj
            obj.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=0.6); obj.select_set(False)
    return obj

def mesh(name, verts, faces):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    return bpy.data.objects.new(name, me)

def box(part, size, at, material, bevel=0.01, seg=2, rot=(0, 0, 0)):
    x, y, z = (v / 2 for v in size)
    o = mesh(part, [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)],
             [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    o.location = at; o.rotation_euler = rot
    return put(o, part, material, bevel, seg)

def cyl(part, r, h, at, material, rot=(0, 0, 0), sides=32, r2=None, bevel=0):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=r, radius2=r if r2 is None else r2, depth=h)
    me = bpy.data.meshes.new(part); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(part, me); o.location = at; o.rotation_euler = rot
    return put(o, part, material, bevel)

def ball(part, r, at, material, scale=(1, 1, 1), sub=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    me = bpy.data.meshes.new(part); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(part, me); o.location = at; o.scale = scale
    return put(o, part, material)

def foliage(part, centre, reach, material, count=420, leaf=0.1, core=None):
    """A clipped shrub: a dark heart covered in small folded leaves that point outwards."""
    ball(part, 1, centre, core or material, tuple(r * 0.84 for r in reach), 2)
    v, f = [], []; c = Vector(centre)
    for k in range(count):
        u = 1 - 2 * (k + 0.5) / count; a = k * 2.39996; q = math.sqrt(1 - u * u); d = Vector((q * math.cos(a), q * math.sin(a), u))
        at = c + Vector((d.x * reach[0], d.y * reach[1], d.z * reach[2])) * random.uniform(0.84, 1.02)
        out = (d + Vector([random.uniform(-0.8, 0.8) for _ in range(3)])).normalized(); side = out.cross(Vector((random.uniform(-1, 1), random.uniform(-1, 1), 1))).normalized()
        up = side.cross(out); L = leaf * random.uniform(0.75, 1.25); i = len(v)
        v += [at, at + out * L * 0.5 + side * L * 0.3 + up * L * 0.1, at + out * L, at + out * L * 0.5 - side * L * 0.3 + up * L * 0.1]; f += [(i, i + 1, i + 2), (i, i + 2, i + 3)]
    return put(mesh(part, v, f), part, material, smooth=False)

def text(part, words, size, at, material, rot=(math.pi / 2, 0, 0), depth=0.004, font="serif", align="CENTER", space=1.0):
    c = bpy.data.curves.new(part, "FONT"); c.body = words; c.size = size; c.extrude = depth; c.align_x = align; c.align_y = "CENTER"; c.space_character = space
    c.resolution_u = 3
    path = {"serif": "C:/Windows/Fonts/georgia.ttf", "sans": "C:/Windows/Fonts/segoeuib.ttf", "script": "C:/Windows/Fonts/segoesc.ttf", "italic": "C:/Windows/Fonts/georgiai.ttf"}[font]
    if os.path.exists(path): c.font = bpy.data.fonts.load(path, check_existing=True)
    o = bpy.data.objects.new(part, c); bpy.context.scene.collection.objects.link(o)
    o.location = at; o.rotation_euler = rot
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    o = bpy.context.view_layer.objects.active
    return put(o, part, material, smooth=False)

def tube(part, points, r, material, sides=8):
    c = bpy.data.curves.new(part, "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = max(1, sides // 4); c.use_fill_caps = True
    s = c.splines.new("POLY"); s.points.add(len(points) - 1)
    for p, v in zip(s.points, points): p.co = (*v, 1)
    o = bpy.data.objects.new(part, c); bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return put(bpy.context.view_layer.objects.active, part, material)

def area(at, target, size, power, colour="#ffffff", spread=180):
    l = bpy.data.lights.new("Area", "AREA"); l.energy = power; l.size = size; l.color = rgb(colour)[:3]; l.spread = math.radians(spread)
    o = bpy.data.objects.new("Area", l); bpy.context.scene.collection.objects.link(o); o.location = at
    o.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    return o

def lamp(at, power, colour="#ffdcb0", r=0.05):
    l = bpy.data.lights.new("Point", "POINT"); l.energy = power; l.shadow_soft_size = r; l.color = rgb(colour)[:3]
    o = bpy.data.objects.new("Point", l); bpy.context.scene.collection.objects.link(o); o.location = at
    return o

def studio(scale=1.0, mood="night", key=(-5, -4.5, 6.5), power=1.0):
    """
    One way of lighting every exhibit: a large soft key from the upper left, very little
    fill, and a long cool strip behind that draws the outline and runs along the metal.
    The mood changes only temperature and the light that is already in the room.
    """
    k = scale
    warm, cool, room, strength = {
        "lamplight": ("#ffd9ae", "#8fb0ee", "#101a34", 0.3),
        "night": ("#ffe6cc", "#b9ccff", "#1a2440", 0.35),
        "steel": ("#f3f6ff", "#a9e6e2", "#1c2629", 0.5),
        "evening": ("#ffd2a0", "#9fc4d8", "#20342f", 0.45),
        "day": ("#fff1dc", "#dfe8ff", "#f0e4d0", 0.85),
    }[mood]
    area(tuple(v * k for v in key), (0, 0, k), 3.4 * k, 1900 * k * k * power, warm)
    area((7 * k, -2 * k, 3 * k), (0, 0, k), 5 * k, 190 * k * k * power, cool)
    strip = area((3 * k, 6 * k, 5.5 * k), (0, 0, k), 1.0 * k, 1150 * k * k * power, cool); strip.data.shape = "RECTANGLE"; strip.data.size_y = 7 * k
    b = bpy.context.scene.world.node_tree.nodes["Background"]; b.inputs[0].default_value = rgb(room); b.inputs[1].default_value = strength

def window(at, target, power=6.0, colour="#ffe2b0", panes=(2, 3), size=(2.6, 3.6), away=4.0):
    """Sunlight through a window that the camera never sees; only its shadow arrives."""
    at, target = Vector(at), Vector(target); d = (target - at).normalized()
    l = bpy.data.lights.new("Sun", "SUN"); l.energy = power; l.angle = 0.03; l.color = rgb(colour)[:3]
    o = bpy.data.objects.new("Sun", l); bpy.context.scene.collection.objects.link(o); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    q = d.to_track_quat("-Z", "Y").to_matrix().to_4x4(); centre = target - d * away; W, H = size; B = 14
    m = mat("Window frame", "#808080", 0.9)
    def bar(cx, cy, w, h):
        x = mesh("frame", [(cx - w / 2, cy - h / 2, 0), (cx + w / 2, cy - h / 2, 0), (cx + w / 2, cy + h / 2, 0), (cx - w / 2, cy + h / 2, 0)], [(0, 1, 2, 3)])
        bpy.context.scene.collection.objects.link(x); x.matrix_world = Matrix.Translation(centre) @ q; x.data.materials.append(m)
        for v in ("visible_camera", "visible_glossy", "visible_diffuse"): setattr(x, v, False)
    bar(-W / 2 - B / 2, 0, B, 3 * B); bar(W / 2 + B / 2, 0, B, 3 * B); bar(0, H / 2 + B / 2, W, B); bar(0, -H / 2 - B / 2, W, B)
    for i in range(1, panes[0]): bar(-W / 2 + W * i / panes[0], 0, 0.1, H)
    for i in range(1, panes[1]): bar(0, -H / 2 + H * i / panes[1], W, 0.1)

def tiles(m, size=(1.2, 0.8), gap=0.012, offset=0.5, depth=0.55, shift=0.12):
    """Cuts a material into slabs, boards or bricks, each a little lighter or darker than the next."""
    n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]
    co = n.new("ShaderNodeTexCoord"); t = n.new("ShaderNodeTexBrick"); t.offset = offset; t.inputs["Scale"].default_value = 1; t.inputs["Brick Width"].default_value = size[0]; t.inputs["Row Height"].default_value = size[1]
    t.inputs["Mortar Size"].default_value = gap; t.inputs["Mortar Smooth"].default_value = 0.3
    t.inputs["Color1"].default_value = (1, 1, 1, 1); t.inputs["Color2"].default_value = (1 - shift * 2,) * 3 + (1,); t.inputs["Mortar"].default_value = (1 - depth,) * 3 + (1,)
    mix = n.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs["Factor"].default_value = 1
    base = b.inputs["Base Color"]
    if base.links: l.new(base.links[0].from_socket, mix.inputs[6])
    else: mix.inputs[6].default_value = base.default_value
    l.new(co.outputs["Object"], t.inputs["Vector"]); l.new(t.outputs["Color"], mix.inputs[7]); l.new(mix.outputs[2], base)
    return m

FADES = []
def faded(o, centre, reach, start=0.5):
    """Ground and walls have no edge: they thin out into the page. The browser repeats the same fade."""
    o["fade"] = [*centre, *reach, start]; o["part"] = o["part"]
    m = o.data.materials[0]
    if any(f[0] == m for f in FADES): return o
    n, l = m.node_tree.nodes, m.node_tree.links
    g = n.new("ShaderNodeNewGeometry"); sub = n.new("ShaderNodeVectorMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = centre
    div = n.new("ShaderNodeVectorMath"); div.operation = "DIVIDE"; div.inputs[1].default_value = reach; ln = n.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"
    mr = n.new("ShaderNodeMapRange"); mr.interpolation_type = "SMOOTHSTEP"; mr.inputs["From Min"].default_value = start; mr.inputs["From Max"].default_value = 1; mr.inputs["To Min"].default_value = 1; mr.inputs["To Max"].default_value = 0
    clear = n.new("ShaderNodeBsdfTransparent"); mix = n.new("ShaderNodeMixShader"); out = next(x for x in n if x.type == "OUTPUT_MATERIAL")
    l.new(g.outputs["Position"], sub.inputs[0]); l.new(sub.outputs[0], div.inputs[0]); l.new(div.outputs[0], ln.inputs[0]); l.new(ln.outputs["Value"], mr.inputs["Value"])
    l.new(mr.outputs["Result"], mix.inputs[0]); l.new(clear.outputs[0], mix.inputs[1]); l.new(n["Principled BSDF"].outputs[0], mix.inputs[2]); l.new(mix.outputs[0], out.inputs[0])
    FADES.append((m, out)); return o

def ground(material, reach=(5, 4), centre=(0, 0), start=0.45, z=0.0, part="ground"):
    """A floor, desk or street under the exhibit, in strips so that its texture can be stretched along x."""
    x, y = reach; cx, cy = centre
    o = put(mesh(part, [(cx - x, cy - y, z), (cx + x, cy - y, z), (cx + x, cy + y, z), (cx - x, cy + y, z)], [(0, 1, 2, 3)]), part, material, smooth=False)
    return faded(o, (cx, cy, z), (x, y, 1), start)

def drop(o, test):
    """Removes faces nobody can see, so they take no room in the atlas."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if test(f.normal)], context="FACES")
    bm.to_mesh(o.data); bm.free()

def plinth(r=2.4, h=0.16, z=0.0, part="body"):
    top = cyl(part, r, h, (0, 0, z - h / 2), mat("Plinth", "#141a2b", 0.42, grain=0.05), sides=96, bevel=0.03)
    drop(top, lambda n: n.z < -0.9)
    ring = cyl(part, r + 0.012, 0.022, (0, 0, z - h * 0.62), mat("Plinth line", "#c9965c", 0.3, 0.9), sides=96)
    drop(ring, lambda n: abs(n.z) > 0.9)

def camera(at, target, fov=32):
    c = bpy.data.cameras.new("Camera"); c.angle = math.radians(fov); c.sensor_fit = "VERTICAL"
    c.angle_y = math.radians(fov)
    o = bpy.data.objects.new("Camera", c); bpy.context.scene.collection.objects.link(o); o.location = at
    o.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = o
    return o

def bake_fine(name, objs, s):
    """Grass and leaves are thinner than a texel, so their light goes onto their vertices. They are turned to face the visitor first: a blade has no dark side."""
    import numpy as np
    eye = s.camera.location; s.cycles.samples = 64 if DRAFT else 512; s.render.bake.margin = 0
    for o in objs:
        bm = bmesh.new(); bm.from_mesh(o.data); w = o.matrix_world
        for f in bm.faces:
            if f.normal.dot(eye - w @ f.calc_center_median()) < 0: f.normal_flip()
        bm.to_mesh(o.data); bm.free()
        for q in list(o.data.color_attributes): o.data.color_attributes.remove(q)
        a = o.data.color_attributes.new("light", "FLOAT_COLOR", "POINT"); o.data.color_attributes.active_color = a
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="COMBINED", target="VERTEX_COLORS")
        a = o.data.color_attributes["light"]; n = len(a.data); c = np.empty(n * 4, np.float32); a.data.foreach_get("color", c)
        # Through the same film curve as everything else: as an image, out and in again.
        side = int(math.ceil(math.sqrt(n))); px = np.zeros(side * side * 4, np.float32); px[:n * 4] = c; px[3::4] = 1
        i = bpy.data.images.new("fine", side, side, float_buffer=True, alpha=False); i.pixels.foreach_set(px); path = f"{ROOT}/renders/{name}-fine.png"; s.render.image_settings.color_mode = "RGB"; i.save_render(path, scene=s)
        j = bpy.data.images.load(path); j.colorspace_settings.name = "Non-Color"; px = np.empty(side * side * 4, np.float32); j.pixels.foreach_get(px); c = px[:n * 4]
        c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32); c[3::4] = 1
        # How far each corner may travel in the wind goes along in the fourth channel.
        if "sway" in o.data.attributes: w_ = np.empty(n, np.float32); o.data.attributes["sway"].data.foreach_get("value", w_); c[3::4] = np.clip(w_, 0, 1)
        a.data.foreach_set("color", c); os.remove(path)

def bake_surface(name, joined, baked, side, s):
    """Which way each surface faces (glTF axes), and how rough and metallic it is: what the browser needs to move the highlights."""
    side //= 2; s.cycles.samples = 24
    nor = bpy.data.images.new(f"{name}-n", side, side, float_buffer=True, alpha=False); glo = bpy.data.images.new(f"{name}-g", side // 2, side // 2, float_buffer=True, alpha=False)
    for i in (nor, glo): i.colorspace_settings.name = "Non-Color"
    mats = {sl.material for o in baked for sl in o.material_slots if sl.material}; s.render.bake.normal_space = "OBJECT"; s.render.bake.normal_r, s.render.bake.normal_g, s.render.bake.normal_b = "POS_X", "POS_Z", "NEG_Y"
    for o in joined.values(): o.hide_render = False
    bpy.ops.object.select_all(action="DESELECT")
    for o in baked: o.select_set(True)
    bpy.context.view_layer.objects.active = baked[0]; bpy.ops.object.duplicate()
    for o in bpy.context.selected_objects:
        if o.data.shape_keys: bpy.context.view_layer.objects.active = o; bpy.ops.object.shape_key_remove(all=True)
    bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
    if len(baked) > 1: bpy.ops.object.join()
    whole = bpy.context.view_layer.objects.active
    for o in joined.values(): o.hide_render = True
    for kind, image in (("NORMAL", nor), ("EMIT", glo)):
        for m in mats:
            n, l = m.node_tree.nodes, m.node_tree.links; n.active.image = image
            if kind == "EMIT":
                b = n["Principled BSDF"]; out = next(x for x in n if x.type == "OUTPUT_MATERIAL"); c = n.new("ShaderNodeCombineColor"); e = n.new("ShaderNodeEmission"); q = b.inputs["Roughness"]
                if q.links: l.new(q.links[0].from_socket, c.inputs[0])
                else: c.inputs[0].default_value = q.default_value
                c.inputs[1].default_value = b.inputs["Metallic"].default_value; l.new(c.outputs[0], e.inputs[0]); l.new(e.outputs[0], out.inputs[0])
        bpy.ops.object.bake(type=kind, margin=6, margin_type="EXTEND", use_clear=True, target="IMAGE_TEXTURES")
    bpy.data.objects.remove(whole)
    for i, k in ((nor, "n"), (glo, "g")): i.filepath_raw = f"{ROOT}/renders/{name}-{k}.png"; i.file_format = "PNG"; i.save()
    for o in joined.values(): o.hide_render = False

def build(name, pivots=None, parents=None, groups=None, size=2048, still=(1200, 900), samples=None, own_uv=(), still_hide=(), export_hide=(), surface=False, fine=()):
    """pivots: part -> origin. parents: part -> part. groups: [(parts or None for the rest, hidden parts, pose callback)]"""
    t0 = time.time()
    s = bpy.context.scene
    pivots, parents = pivots or {}, parents or {}
    bpy.ops.wm.save_as_mainfile(filepath=f"{ROOT}/source/{name}.blend", compress=True)
    objs = [o for o in s.collection.objects if "part" in o]
    for o in objs:
        if o["part"] in still_hide: o.hide_render = True
    s.render.film_transparent = True
    s.render.bake.view_from = "ACTIVE_CAMERA"  # reflections as the visitor first sees them
    s.render.resolution_x, s.render.resolution_y = still
    s.render.resolution_percentage = 50 if DRAFT or PREVIEW else 100
    s.cycles.samples = 48 if DRAFT or PREVIEW else 256
    s.cycles.use_denoising = True
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"
    s.render.filepath = f"{ROOT}/renders/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("STILL", name, round(time.time() - t0, 1))
    if PREVIEW: return

    # Join each part, keeping materials.
    parts = {}
    for o in objs:
        o.hide_render = False
        parts.setdefault(o["part"], []).append(o)
    joined = {}
    for part, group in parts.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in group:
            if not o.data.uv_layers.get("src"): o.data.uv_layers.new(name="src")
            o.select_set(True)
        bpy.context.view_layer.objects.active = group[0]
        if not group[0].data.shape_keys: bpy.ops.object.convert(target="MESH")
        if len(group) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active
        o.name = part; o.data.name = part
        if not o.data.shape_keys: bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        s.cursor.location = pivots.get(part, (0, 0, 0))
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        joined[part] = o
    own_uv = (*own_uv, *fine)
    baked = [o for p, o in joined.items() if p not in own_uv]
    for o in baked:
        o.data.uv_layers.active = o.data.uv_layers.new(name="bake")
    bpy.ops.object.select_all(action="DESELECT")
    for o in baked: o.select_set(True)
    bpy.context.view_layer.objects.active = baked[0]
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0016, area_weight=0.2)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Ground and walls take bands of their own at the bottom of the atlas.
    wide = [o for o in baked if "fade" in o]
    if wide:
        low = 0.17 * len(wide)
        for o in baked:
            uv = o.data.uv_layers.active.data
            if o in wide: continue
            for d in uv: d.uv.y = low + d.uv.y * (1 - low)
        for k, o in enumerate(wide):
            flat = max(p.co.z for p in o.data.vertices) - min(p.co.z for p in o.data.vertices) < 0.01
            up = 1 if flat else 2
            xs = [v.co.x for v in o.data.vertices]; ys = [v.co[up] for v in o.data.vertices]; uv = o.data.uv_layers.active.data
            for p in o.data.polygons:
                for li in p.loop_indices:
                    c = o.data.vertices[o.data.loops[li].vertex_index].co
                    uv[li].uv = (0.004 + 0.992 * (c.x - min(xs)) / (max(xs) - min(xs)), 0.17 * k + 0.004 + 0.162 * (c[up] - min(ys)) / (max(ys) - min(ys)))
    for m_, out in FADES:
        tree = m_.node_tree; tree.links.new(tree.nodes["Principled BSDF"].outputs[0], out.inputs[0])

    tri = sum(len(o.data.polygons) for o in baked)
    print("STILL unwrapped", name, "faces", tri, round(time.time() - t0, 1), flush=True)
    side = size // 2 if DRAFT else size
    img = bpy.data.images.new(f"{name}-bake", side, side, float_buffer=True, alpha=False)
    for m in {sl.material for o in baked for sl in o.material_slots if sl.material}:
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = img
        for n in m.node_tree.nodes: n.select = False
        t.select = True; m.node_tree.nodes.active = t
    s.cycles.samples = 64 if DRAFT else (samples or 700)
    done = set()
    groups = groups or [(None, (), None)]
    named = {p for g in groups if g[0] for p in g[0]}
    for members, hidden, pose in groups:
        chosen = [p for p in joined if (p in members if members else p not in named) and p not in own_uv]
        for p, o in joined.items(): o.hide_render = p in hidden
        undo = pose(joined) if pose else None
        bpy.ops.object.select_all(action="DESELECT")
        for p in chosen: joined[p].select_set(True)
        bpy.context.view_layer.objects.active = joined[chosen[0]]
        # Every bake call has a fixed cost of several seconds, so a group is baked as one
        # temporary object. The copies share the originals' UVs, so the atlas is the same.
        bpy.ops.object.duplicate()
        for o in bpy.context.selected_objects:
            if o.data.shape_keys: bpy.context.view_layer.objects.active = o; bpy.ops.object.shape_key_remove(all=True)
        bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
        if len(chosen) > 1: bpy.ops.object.join()
        whole = bpy.context.view_layer.objects.active
        for p in chosen: joined[p].hide_render = True
        print("STILL baking", name, len(chosen), "parts", round(time.time() - t0, 1), flush=True)
        bpy.ops.object.bake(type="COMBINED", margin=6, margin_type="EXTEND", use_clear=not done, target="IMAGE_TEXTURES")
        bpy.data.objects.remove(whole)
        done.update(chosen)
        if undo: undo()
    for o in joined.values(): o.hide_render = False
    print("BAKED", name, round(time.time() - t0, 1), flush=True)
    if fine: bake_fine(name, [joined[p] for p in fine], s); print("BAKED fine", name, round(time.time() - t0, 1), flush=True)
    flat = f"{ROOT}/renders/{name}-atlas.png"
    s.render.image_settings.color_mode = "RGB"
    img.save_render(flat, scene=s)
    if surface: bake_surface(name, joined, baked, side, s); print("BAKED surface", name, round(time.time() - t0, 1), flush=True)

    m = bpy.data.materials.new("baked"); m.use_nodes = True
    t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(flat)
    m.node_tree.links.new(t.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
    plain = bpy.data.materials.new("live"); plain.use_nodes = True
    tris = 0
    for p, o in joined.items():
        o.data.materials.clear(); o.data.materials.append(plain if p in own_uv else m)
        for poly in o.data.polygons: poly.material_index = 0
        for layer in [l.name for l in o.data.uv_layers if l.name != ("src" if p in own_uv else "bake")]: o.data.uv_layers.remove(o.data.uv_layers[layer])
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
    for child, parent in parents.items():
        c, q = joined[child], joined[parent]
        c.parent = q; c.matrix_parent_inverse = q.matrix_world.inverted()
    for o in list(s.collection.objects):
        if o.type == "LIGHT": bpy.data.objects.remove(o)
    bpy.ops.export_scene.gltf(filepath=f"{ROOT}/renders/{name}.glb", export_format="GLB", export_cameras=True, export_animations=False,
                              export_normals=False, export_vertex_color="ACTIVE" if fine else "MATERIAL", export_all_vertex_colors=False, export_extras=True, export_morph=True, export_morph_normal=False, export_image_format="AUTO", export_apply=False)
    info = {"name": name, "triangles": tris, "parts": len(joined), "atlas": side, "glb_kb": round(os.path.getsize(f"{ROOT}/renders/{name}.glb") / 1024), "seconds": round(time.time() - t0)}
    json.dump(info, open(f"{ROOT}/renders/{name}.json", "w"))
    print("DONE", json.dumps(info))
