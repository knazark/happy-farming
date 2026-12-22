# The farm's own plant library: one storybook model per crop, built by script.
#
# Run:  Blender --background --factory-startup --python assets-src/toybox/plants.blender.py
# Writes public/models/plants/<crop>.glb. Each file holds two objects:
#   "plant" - stems, leaves, trunk: shown from the moment the crop takes its shape;
#   "fruit" - what gets harvested: shown once the crop starts fruiting, tinted green until ripe.
# One file is ONE plant; the game stands several on a plot (see crops3d.plantSpots).
# Units are the game's: a plot is 2.7 wide. Up is +Z here; the exporter turns it into glTF's +Y.

import bpy, math, os
from mathutils import Vector, Euler

ROOT = "/Users/knazark/work/happyFarming"
OUT = ROOT + "/public/models/plants/"
PREVIEW = ROOT + "/assets-src/toybox/"

LEAF, DARK_LEAF, LIGHT_LEAF = "#5cc24a", "#3f9f45", "#8fd864"
WOOD, STEM = "#8d6748", "#6fae3c"


def linear(hex_color):
    def ch(i):
        c = int(hex_color[i:i + 2], 16) / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (ch(1), ch(3), ch(5))


class Plant:
    def __init__(self):
        self.groups = {"plant": [], "fruit": []}
        self.mats = {}

    def mat(self, color):
        if color not in self.mats:
            m = bpy.data.materials.new(color)
            m.use_nodes = True
            m.diffuse_color = (*linear(color), 1)
            bsdf = m.node_tree.nodes["Principled BSDF"]
            bsdf.inputs["Base Color"].default_value = (*linear(color), 1)
            bsdf.inputs["Roughness"].default_value = 0.9
            self.mats[color] = m
        return self.mats[color]

    def _add(self, group, color):
        o = bpy.context.active_object
        o.data.materials.append(self.mat(color))
        self.groups[group].append(o)
        return o

    def ball(self, group, at, r, color, rot=(0, 0, 0), detail=1):
        radii = r if isinstance(r, tuple) else (r, r, r)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8 + detail * 2, ring_count=5 + detail, radius=1, location=at, rotation=rot)
        bpy.context.active_object.scale = radii
        return self._add(group, color)

    def rod(self, group, a, b, r, color, r2=None, sides=6):
        """A stem or trunk from a (thick end) to b."""
        a, b = Vector(a), Vector(b)
        d = b - a
        bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r, radius2=r if r2 is None else r2, depth=d.length,
                                        location=(a + b) / 2, rotation=d.to_track_quat("Z", "Y").to_euler())
        return self._add(group, color)

    def leaf(self, group, at, length, width, color, yaw, pitch, thick=0.025):
        """A flat rounded leaf growing out of `at`: yaw turns it around, pitch lifts its tip."""
        turn = Euler((pitch, 0, yaw), "XYZ")
        centre = Vector(at) + turn.to_matrix() @ Vector((0, length / 2, 0))
        return self.ball(group, centre, (width / 2, length / 2, thick), color, rot=tuple(turn), detail=0)

    def shiny(self, at, r, color, detail=1):
        """A round fruit with a toy-like glint on the side the player sees."""
        self.ball("fruit", at, r, color, detail=detail)
        rr = r if isinstance(r, tuple) else (r, r, r)
        self.ball("fruit", Vector(at) + Vector((rr[0] * 0.42, -rr[1] * 0.42, rr[2] * 0.62)), min(rr) * 0.24, "#ffffff", detail=0)

    def finish(self, name, scale=1.0):
        made = []
        for group, objs in self.groups.items():
            bpy.ops.object.select_all(action="DESELECT")
            for o in objs:
                o.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            if len(objs) > 1:
                bpy.ops.object.join()
            o = bpy.context.active_object
            o.name = group
            if scale != 1.0:
                o.scale = (scale, scale, scale)
                bpy.ops.object.transform_apply(scale=True)
            o.data.name = name + "_" + group
            for p in o.data.polygons:
                p.use_smooth = True
            made.append(o)
        return made


def ring(n, start=0.0):
    return [start + i / n * 2 * math.pi for i in range(n)]


# ---------------------------------------------------------------- the crops

def wheat(p):
    for dx, dy, lean in ((0, 0, 0.03), (0.1, 0.06, 0.09), (-0.09, 0.05, -0.08)):
        top = Vector((dx + lean, dy, 0.66))
        p.rod("plant", (dx, dy, 0), top, 0.02, "#b9c653", 0.014, sides=5)
        p.leaf("plant", (dx, dy, 0.16), 0.34, 0.07, "#9bbf3b", lean * 20 + dx * 9, 0.9)
        p.ball("fruit", top + Vector((lean * 0.3, 0, 0.14)), (0.07, 0.07, 0.2), "#f2c744")
        for side in (1, -1):
            p.ball("fruit", top + Vector((lean * 0.3 + side * 0.04, 0, 0.09)), (0.03, 0.03, 0.08), "#f2d375", detail=0)


def parsley(p):
    for i, a in enumerate(ring(6)):
        tip = Vector((math.cos(a) * 0.17, math.sin(a) * 0.17, 0.2 + (i % 2) * 0.05))
        p.rod("plant", (0, 0, 0), tip, 0.014, "#5aa84a", sides=4)
        p.ball("plant", tip, (0.11, 0.11, 0.06), "#3f9e3a", detail=0)
    for a in ring(3, 0.5):
        p.ball("fruit", (math.cos(a) * 0.07, math.sin(a) * 0.07, 0.34), (0.1, 0.1, 0.07), "#6fd052", detail=0)


def carrot(p):
    for i, a in enumerate(ring(5)):
        p.leaf("plant", (0, 0, 0.08), 0.42 - (i % 2) * 0.08, 0.1, LEAF if i % 2 else LIGHT_LEAF, a, 1.05 - (i % 2) * 0.25)
    p.rod("fruit", (0, 0, 0.14), (0, 0, -0.04), 0.115, "#ff8a2a", 0.085, sides=8)
    p.ball("fruit", (0, 0, 0.14), (0.115, 0.115, 0.045), "#ff9d45", detail=0)


def potato(p):
    p.ball("plant", (0, 0, 0.25), 0.2, DARK_LEAF)
    for i, a in enumerate(ring(4, 0.4)):
        p.ball("plant", (math.cos(a) * 0.2, math.sin(a) * 0.2, 0.16), 0.16, LEAF if i % 2 else DARK_LEAF)
    for a in (0.6, 3.4):
        p.ball("plant", (math.cos(a) * 0.14, math.sin(a) * 0.14, 0.43), 0.045, "#fff8e1", detail=0)
    for a, r in ((1.2, 0.36), (3.2, 0.38), (5.0, 0.34)):
        p.ball("fruit", (math.cos(a) * r, math.sin(a) * r, 0.05), (0.1, 0.13, 0.085), "#c8a165", rot=(0, 0, a))


def bush(p, leaf_a, leaf_b, size=1.0):
    p.ball("plant", (0, 0, 0.34 * size), 0.27 * size, leaf_a, detail=2)
    for i, a in enumerate(ring(4, 0.7)):
        p.ball("plant", (math.cos(a) * 0.19 * size, math.sin(a) * 0.19 * size, 0.24 * size), 0.19 * size, leaf_b if i % 2 else leaf_a)
    return [Vector((math.cos(a) * 0.4 * size, math.sin(a) * 0.4 * size, z * size)) for a, z in
            ((0.3, 0.2), (1.5, 0.36), (2.6, 0.18), (3.7, 0.34), (4.8, 0.2), (5.7, 0.42))]


def tomato(p):
    p.rod("plant", (0.05, 0.05, 0), (0.05, 0.05, 0.75), 0.022, WOOD, sides=5)
    for at in bush(p, DARK_LEAF, LEAF)[:5]:
        p.shiny(at, 0.12, "#f0382f")
        p.ball("fruit", at + Vector((0, 0, 0.11)), (0.06, 0.06, 0.02), "#2e7d32", detail=0)


def pepper(p):
    for i, at in enumerate(bush(p, LEAF, LIGHT_LEAF)[:5]):
        p.rod("fruit", at + Vector((0, 0, 0.06)), at + Vector((0, 0, -0.2)), 0.075, "#e53935" if i % 2 else "#fbb62a", 0.028, sides=7)
        p.ball("fruit", at + Vector((0, 0, 0.07)), (0.045, 0.045, 0.025), "#2e7d32", detail=0)


def eggplant(p):
    for at in bush(p, DARK_LEAF, LEAF)[:4]:
        p.shiny(at + Vector((0, 0, -0.04)), (0.09, 0.09, 0.17), "#7b1fa2")
        p.ball("fruit", at + Vector((0, 0, 0.12)), (0.065, 0.065, 0.03), "#33691e", detail=0)


def blueberry(p):
    spots = bush(p, "#5aa85a", "#4a9a4a", 1.1)
    for at in spots:
        for dx, dz in ((0, 0), (0.07, 0.05), (-0.05, 0.07)):
            p.ball("fruit", at + Vector((dx * 1.2, 0, dz * 1.2)), 0.065, "#3f51d1", detail=0)


def strawberry(p):
    for i, a in enumerate(ring(6)):
        p.leaf("plant", (0, 0, 0.06), 0.3, 0.2, LEAF if i % 2 else DARK_LEAF, a, 0.3, thick=0.03)
    p.ball("plant", (0, 0, 0.12), (0.14, 0.14, 0.09), LIGHT_LEAF, detail=0)
    p.ball("plant", (0.05, 0.02, 0.2), 0.04, "#fffde7", detail=0)
    for a in ring(4, 0.5):
        at = Vector((math.cos(a) * 0.3, math.sin(a) * 0.3, 0.09))
        p.rod("fruit", at + Vector((0, 0, 0.05)), at + Vector((math.cos(a) * 0.03, math.sin(a) * 0.03, -0.1)), 0.09, "#f0344e", 0.025, sides=7)
        p.ball("fruit", at + Vector((0, 0, 0.06)), (0.07, 0.07, 0.025), "#2e7d32", detail=0)


def corn(p):
    p.rod("plant", (0, 0, 0), (0, 0, 1.25), 0.042, STEM, 0.024)
    for i in range(6):
        p.leaf("plant", (0, 0, 0.22 + i * 0.16), 0.52 - i * 0.03, 0.12, "#6fae3c" if i % 2 else "#84c04a", i * 2.4, 0.45 - i * 0.03)
    p.ball("plant", (0, 0, 1.3), (0.05, 0.05, 0.1), "#d9c27a", detail=0)
    for sx, z in ((1, 0.62), (-1, 0.84)):
        p.ball("fruit", (sx * 0.11, 0, z), (0.09, 0.09, 0.2), "#ffdd33", rot=(0, sx * 0.3, 0))
        p.leaf("fruit", (sx * 0.05, 0.03, z - 0.17), 0.3, 0.13, "#9ccc65", 0, 1.35)


def sunflower(p):
    p.rod("plant", (0, 0, 0), (0, -0.02, 1.2), 0.04, "#4a9a3a", 0.028)
    for i in range(3):
        p.leaf("plant", (0, 0, 0.35 + i * 0.25), 0.36, 0.22, "#4a9a3a" if i % 2 else "#5cab48", i * 2.3 + 0.6, 0.35)
    tilt = 0.35  # the face looks forward and a little up
    face = Euler((tilt, 0, 0), "XYZ").to_matrix()
    c = Vector((0, -0.06, 1.26))
    p.ball("plant", c + face @ Vector((0, 0.03, 0)), (0.15, 0.05, 0.15), "#4a9a3a", rot=(tilt, 0, 0), detail=0)
    p.ball("fruit", c, (0.15, 0.05, 0.15), "#6d4321", rot=(tilt, 0, 0))
    for a in ring(11):
        at = c + face @ Vector((math.cos(a) * 0.21, 0.01, math.sin(a) * 0.21))
        p.ball("fruit", at, (0.055, 0.02, 0.1), "#fbc02d", rot=tuple((Euler((tilt, 0, 0)).to_matrix() @ Euler((0, math.pi / 2 - a, 0)).to_matrix()).to_euler()), detail=0)


def cabbage(p):
    for i, a in enumerate(ring(6)):
        p.leaf("plant", (math.cos(a) * 0.06, math.sin(a) * 0.06, 0.05), 0.42, 0.36, "#6dab54" if i % 2 else "#5c9a48", a - math.pi / 2, 0.45, thick=0.035)
    p.ball("fruit", (0, 0, 0.22), 0.23, "#b9de7a", detail=2)
    for a in (0.5, 2.6, 4.6):
        p.ball("fruit", (math.cos(a) * 0.05, math.sin(a) * 0.05, 0.2), (0.22, 0.22, 0.21), "#a5d06a", rot=(0.2, 0, a), detail=0)


def vine(p, leaf_a, leaf_b, reach=0.5):
    p.rod("plant", (-reach, 0.1, 0.03), (0, 0, 0.05), 0.02, STEM, sides=4)
    p.rod("plant", (0, 0, 0.05), (reach * 0.8, -0.2, 0.03), 0.02, STEM, sides=4)
    for i, (x, y) in enumerate(((-0.45, 0.12), (-0.2, -0.16), (0.08, 0.2), (0.34, -0.22), (-0.05, -0.02))):
        p.ball("plant", (x * reach / 0.5, y, 0.1 + (i % 2) * 0.05), (0.16, 0.16, 0.03), leaf_b if i % 2 else leaf_a, rot=(0.15, 0.1 * i, i), detail=0)


def pumpkin(p):
    vine(p, DARK_LEAF, LEAF)
    c = Vector((0.12, 0.05, 0.2))
    for a in ring(6):
        p.ball("fruit", c + Vector((math.cos(a) * 0.1, math.sin(a) * 0.1, 0)), (0.13, 0.19, 0.2), "#f57c00", rot=(0, 0, a + math.pi / 2))
    p.rod("fruit", c + Vector((0, 0, 0.17)), c + Vector((0.03, 0, 0.3)), 0.035, "#6b8e3a", 0.02, sides=5)


def watermelon(p):
    vine(p, LEAF, LIGHT_LEAF)
    c = Vector((0.1, 0.04, 0.22))
    p.shiny(c, (0.3, 0.23, 0.23), "#4caf50", detail=2)
    for i in range(5):
        x = (i - 2) * 0.11
        k = math.sqrt(max(0.05, 1 - (x / 0.3) ** 2))
        p.ball("fruit", c + Vector((x, 0, 0)), (0.022, 0.234 * k, 0.234 * k), "#1b5e20", detail=1)


def cucumber(p):
    vine(p, DARK_LEAF, LEAF, reach=0.34)
    # the cucumbers lie on top of the leaves, big and bright, so they read from above
    for x, y, a, z in ((0.14, 0.12, 0.5, 0.2), (-0.16, -0.1, 2.2, 0.19), (0.02, -0.26, 1.3, 0.17)):
        p.ball("fruit", (x, y, z), (0.085, 0.27, 0.085), "#8bc34a", rot=(0, 0, a), detail=2)
        tip = Vector((-math.sin(a), math.cos(a), 0)) * 0.25
        p.ball("fruit", Vector((x, y, z)) + tip, 0.05, "#558b2f", detail=0)
    p.ball("plant", (0.3, 0.1, 0.16), 0.05, "#fdd835", detail=0)


def trellis(p, leaf_a, leaf_b):
    for x in (-0.7, 0.7):
        p.rod("plant", (x, 0, 0), (x, 0, 1.05), 0.04, WOOD, 0.035)
    for z in (0.55, 0.98):
        p.rod("plant", (-0.76, 0, z), (0.76, 0, z), 0.02, WOOD, sides=4)
    for i in range(9):
        x = -0.64 + i * 0.16
        p.ball("plant", (x, (i % 2 - 0.5) * 0.1, 0.9 - (i % 3) * 0.16), (0.16, 0.07, 0.14), leaf_b if i % 2 else leaf_a, rot=(0, 0.3 * (i % 3 - 1), 0), detail=0)


def grape(p):
    trellis(p, "#5aa85a", "#4a9a4a")
    for x in (-0.48, -0.16, 0.16, 0.48):
        for row, n in enumerate((3, 2, 1)):
            for k in range(n):
                p.ball("fruit", (x + (k - (n - 1) / 2) * 0.075, -0.07, 0.72 - row * 0.075), 0.05, "#7b1fa2", detail=0)


def peas(p):
    trellis(p, "#6dbf5a", "#5aae4a")
    for i, x in enumerate((-0.52, -0.3, -0.06, 0.18, 0.4, 0.58)):
        p.ball("fruit", (x, -0.08, 0.7 - (i % 2) * 0.22), (0.035, 0.035, 0.12), "#9ccc65", rot=(0, 0.25 * (i % 2 * 2 - 1), 0), detail=0)
    for x in (-0.4, 0.3):
        p.ball("plant", (x, -0.08, 0.95), 0.04, "#fafafa", detail=0)


def tree(p, leaf_a, leaf_b):
    p.rod("plant", (0, 0, 0), (0, 0, 0.95), 0.14, WOOD, 0.09, sides=7)
    p.rod("plant", (0, 0, 0.6), (0.25, 0.05, 0.95), 0.05, WOOD, 0.035, sides=5)
    p.ball("plant", (0, 0, 1.38), 0.52, leaf_a, detail=3)
    for i, a in enumerate(ring(5, 0.3)):
        p.ball("plant", (math.cos(a) * 0.4, math.sin(a) * 0.4, 1.2 + (i % 2) * 0.12), 0.36, leaf_b if i % 2 else leaf_a, detail=2)
    p.ball("plant", (0.05, 0, 1.78), 0.34, leaf_b, detail=2)
    c = Vector((0, 0, 1.33))
    out = []
    for a, lift in ((0.2, -0.25), (1.1, 0.15), (2.0, -0.3), (2.9, 0.2), (3.8, -0.2), (4.7, 0.1), (5.6, -0.35), (0.7, 0.5), (3.4, 0.55)):
        w = math.sqrt(1 - lift * lift)
        out.append(c + Vector((math.cos(a) * w * 0.8, math.sin(a) * w * 0.8, lift * 0.68)))
    return out


def apple(p):
    for i, at in enumerate(tree(p, "#4f9f3f", "#62b34c")):
        p.shiny(at, 0.115, "#f0382f" if i % 3 else "#f8cc45")
        p.rod("fruit", at + Vector((0, 0, 0.09)), at + Vector((0.01, 0, 0.16)), 0.012, "#5d4037", sides=4)


def cherry(p):
    for at in tree(p, "#4caf50", "#5fbd58"):
        for dx in (-0.045, 0.045):
            p.ball("fruit", at + Vector((dx * 1.3, 0, -0.05)), 0.068, "#d81b2a", detail=0)
            p.rod("fruit", at + Vector((dx, 0, 0)), at + Vector((0, 0, 0.1)), 0.008, "#5d7a2a", sides=4)


def peach(p):
    for at in tree(p, "#66bb6a", "#7ccb78"):
        p.shiny(at, 0.115, "#ffb08f")
        p.ball("fruit", at + Vector((-0.04, -0.02, -0.02)), 0.095, "#ff8a65", detail=0)


CROPS = {
    "wheat": wheat, "parsley": parsley, "carrot": carrot, "potato": potato, "tomato": tomato, "pepper": pepper,
    "eggplant": eggplant, "blueberry": blueberry, "strawberry": strawberry, "corn": corn, "sunflower": sunflower,
    "cabbage": cabbage, "pumpkin": pumpkin, "watermelon": watermelon, "melon": apple, "cucumber": cucumber,
    "grape": grape, "peas": peas, "cherry": cherry, "peach": peach,
}


# Trees fill their plot.
SCALE = {"melon": 1.4, "cherry": 1.4, "peach": 1.4}


def render(name, objs):
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"; sc.render.resolution_x = sc.render.resolution_y = 300; sc.render.film_transparent = True
    sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "MATERIAL"
    top = max((o.matrix_world @ Vector(c)).z for o in objs for c in o.bound_box)
    wide = max(abs((o.matrix_world @ Vector(c)).x) for o in objs for c in o.bound_box)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.data.ortho_scale = max(top, wide * 2) * 1.45 + 0.2
    d = Vector((0.7, -1, 0.6)).normalized(); cam.location = Vector((0, 0, top / 2)) + d * 8
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = f"{PREVIEW}plant-{name}.png"
    bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    only = os.environ.get("TOYBOX_ONLY")
    report = {}
    for name in (only.split(",") if only else CROPS):
        bpy.ops.wm.read_homefile(use_empty=True, use_factory_startup=True)
        p = Plant()
        CROPS[name](p)
        objs = p.finish(name, SCALE.get(name, 1.0))
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        path = OUT + name + ".glb"
        bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_animations=False, export_yup=True)
        report[name] = (os.path.getsize(path), sum(len(o.data.polygons) for o in objs))
        render(name, objs)
    print("PLANTS", report)


main()
