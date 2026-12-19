"""One bay of the exhibition hall for homepage prototype C. Bays repeat, so light falls in from the neighbours too."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kit import *
start()
W, HGT, L = 7.0, 8.4, 9.0  # half width, height, bay length along y
wall = mat("Cast concrete", "#4c4a4b", 0.75, grain=0.35, scale=9, vary=0.3); fin = mat("Fin", "#363437", 0.7, grain=0.25, scale=12, vary=0.2); soffit = mat("Soffit", "#2a292d", 0.85, grain=0.2, scale=8)
slot = mat("Slot", "#ffd2a0", 0.5, glow=16); cool = mat("Cool slot", "#aebfff", 0.5, glow=3.0); floor = mat("Floor", "#08080b", 0.3)
def bay(y0, keep):
    made = []
    def add(o): made.append(o); return o
    for s in (-1, 1):
        # A deep recess in each bay, washed from a hidden slot above, between two leaning fins.
        x = s * W
        add(box("body", (0.3, L, HGT), (x + s * 1.75, y0, HGT / 2), wall, 0))
        for y, d in ((y0 - L / 2 + 0.45, 1.0), (y0 + L / 2 - 0.45, 1.0)): add(box("body", (2.0, 0.9, HGT), (x + s * 0.75, y, HGT / 2), fin, 0.04))
        add(box("body", (2.0, L - 1.8, 1.1), (x + s * 0.75, y0, HGT - 0.55), fin, 0.04)); add(box("body", (0.1, L - 2.2, 0.05), (x + s * 1.45, y0, HGT - 1.13), slot, 0))
        add(box("body", (1.5, L - 1.8, 0.35), (x + s * 0.9, y0, 0.175), fin, 0.03)); add(box("body", (0.03, L - 2.0, 0.03), (x + s * 0.13, y0, 0.06), slot, 0))
        l = area((x + s * 1.2, y0, HGT - 1.25), (x + s * 1.5, y0, 0), 0.5, 520, "#ffc890"); l.data.shape = "RECTANGLE"; l.data.size = 0.35; l.data.size_y = L - 2.6
        g = area((x + s * 0.5, y0, 0.45), (x + s * 1.5, y0, 3.5), 0.3, 60, "#8fa4ff"); g.data.shape = "RECTANGLE"; g.data.size = 0.2; g.data.size_y = L - 2.6
        # Board marks in the concrete.
        for k in range(1, 7): add(box("body", (0.02, L - 1.8, 0.02), (x + s * 1.59, y0, 0.35 + k * 0.98), fin, 0))
    for k in range(3): add(box("body", (2 * W - 0.4, 0.5, 0.9), (0, y0 - L / 2 + L * (k + 0.5) / 3, HGT - 0.2), soffit, 0.03))
    add(box("body", (2 * W, L, 0.2), (0, y0, HGT + 0.5), soffit, 0)); add(box("body", (0.14, L, 0.05), (0, y0, HGT + 0.38), cool, 0))
    f = box("floor", (2 * W, L, 0.1), (0, y0, -0.05), floor, 0); f.name = "frame_floor"; del f["part"]
    for o in made:
        if not keep:
            for m in list(o.modifiers): o.modifiers.remove(m)
            o.name = "frame_" + o.name; del o["part"]
for k in range(-3, 4): bay(k * L, k == 0)
b = bpy.context.scene.world.node_tree.nodes["Background"]; b.inputs[0].default_value = (0, 0, 0, 1); b.inputs[1].default_value = 0
camera((0, -22, 2.4), (0, 0, 3.2), 46)
build("hall", still=(1600, 900), samples=1400)
