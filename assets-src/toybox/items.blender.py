# Small things that have no model on the farm (what the animals give, the hive, the coin,
# the menu's signs), built here from simple shapes and rendered as icons like the rest.
#   Blender --background --factory-startup --python assets-src/toybox/items.blender.py
import bpy, math, os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "icons")
SIZE = 192
ONLY = set(filter(None, os.environ.get("TOYBOX_ONLY", "").split(",")))


def lin(c):
    return tuple(((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1,)


def hexc(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


MATS = {}


def mat(color):
    if color not in MATS:
        m = bpy.data.materials.new(color)
        m.diffuse_color = lin(hexc(color))
        m.roughness = 0.9
        MATS[color] = m
    return MATS[color]


def done(o, color, rot=None, scale=None):
    if rot:
        o.rotation_euler = rot
    if scale:
        o.scale = scale
    o.data.materials.append(mat(color))
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def ball(at, r, color, rot=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, location=at)
    r = (r, r, r) if isinstance(r, (int, float)) else r
    return done(bpy.context.object, color, rot, r)


def cyl(at, r, h, color, rot=None, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r, radius2=r if r2 is None else r2, depth=h, location=at)
    o = done(bpy.context.object, color, rot)
    for p in o.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    return o


def box(at, size, color, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    o = done(bpy.context.object, color, rot, size)
    for p in o.data.polygons:
        p.use_smooth = False
    return o


def torus(at, R, r, color, rot=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=28, minor_segments=10, location=at)
    return done(bpy.context.object, color, rot)


X = math.pi / 2
WHITE, CREAM, WOOD, DARK = "#fbf7ee", "#fff1d6", "#a8743e", "#5b3a1e"


def egg():
    ball((0, 0, 0.62), (0.46, 0.46, 0.62), CREAM)
    ball((0.55, 0.35, 0.42), (0.32, 0.32, 0.42), "#f3d9b0")


def feather(color="#8fa8c4", tip="#dfe9f3"):
    cyl((0, 0, 0.75), 0.03, 1.5, CREAM, rot=(0, 0.45, 0))
    ball((0.16, 0, 0.95), (0.26, 0.05, 0.62), color, rot=(0, 0.45, 0))
    ball((0.36, 0, 1.38), (0.16, 0.055, 0.26), tip, rot=(0, 0.45, 0))


def down():
    for x, y, z, r in ((0, 0, 0.4, 0.4), (0.38, 0.1, 0.48, 0.32), (-0.34, 0.12, 0.46, 0.3), (0.05, -0.1, 0.78, 0.3), (0.2, 0.3, 0.3, 0.28)):
        ball((x, y, z), r, WHITE)
    ball((-0.1, -0.42, 0.3), (0.12, 0.03, 0.26), "#dfe9f3", rot=(0.4, 0.6, 0))


def meat():
    ball((0, 0, 0.5), (0.62, 0.3, 0.5), "#d9534f")
    ball((0.05, -0.2, 0.52), (0.4, 0.14, 0.32), "#f08a7e")
    ball((0.05, -0.3, 0.52), (0.13, 0.06, 0.13), WHITE)
    ball((0, 0.05, 0.94), (0.5, 0.26, 0.12), CREAM)


def wool():
    ball((0, 0, 0.55), 0.55, "#f4ead8")
    for i, (rx, ry) in enumerate(((0.3, 0.2), (1.2, 0.5), (0.7, -0.9), (X, 0.3))):
        torus((0, 0, 0.55), 0.53 - i * 0.01, 0.045, "#dcc9a3", rot=(rx, ry, 0))
    cyl((0.55, -0.3, 0.12), 0.04, 0.6, "#dcc9a3", rot=(0, X, 0.5))


def milk():
    cyl((0, 0, 0.42), 0.34, 0.84, WHITE)
    cyl((0, 0, 0.98), 0.34, 0.28, WHITE, r2=0.17)
    cyl((0, 0, 1.2), 0.17, 0.18, WHITE)
    cyl((0, 0, 1.33), 0.2, 0.1, "#4a90d9")
    cyl((0, 0, 0.45), 0.345, 0.34, "#8fc7ff")


def mushroom():
    cyl((0, 0, 0.3), 0.2, 0.6, CREAM, r2=0.15)
    ball((0, 0, 0.62), (0.58, 0.58, 0.4), "#d94a3a")
    cyl((0, 0, 0.6), 0.5, 0.05, CREAM)
    for x, y, z in ((0.25, -0.3, 0.84), (-0.3, -0.2, 0.82), (0, -0.05, 0.99), (0.36, 0.2, 0.84), (-0.1, -0.5, 0.7)):
        ball((x, y, z), (0.1, 0.1, 0.06), WHITE)


def fish():
    ball((0, 0, 0.5), (0.62, 0.2, 0.34), "#5aa9e6")
    ball((0.05, 0, 0.42), (0.5, 0.205, 0.2), "#bfe2ff")
    cyl((-0.72, 0, 0.5), 0.02, 0.34, "#3d86c6", rot=(0, -X, 0), r2=0.3)
    cyl((0, 0, 0.86), 0.24, 0.2, "#3d86c6", rot=(0, 0.3, 0), r2=0.02)
    ball((0.4, -0.17, 0.58), 0.075, WHITE)
    ball((0.42, -0.22, 0.58), 0.04, "#222222")


def bone():
    cyl((0, 0, 0.4), 0.11, 1.0, WHITE, rot=(0, 1.1, 0))
    for sx in (1, -1):
        c = Vector((sx * 0.45, 0, 0.4 + sx * 0.23))
        ball(c + Vector((sx * 0.02, 0, 0.13)), 0.17, WHITE)
        ball(c + Vector((sx * 0.1, 0, -0.1)), 0.17, WHITE)


def drumstick():
    ball((0.1, 0, 0.72), (0.44, 0.4, 0.5), "#c9742b")
    ball((0.2, -0.12, 0.86), (0.2, 0.2, 0.24), "#e09548")
    cyl((-0.28, 0, 0.26), 0.09, 0.6, WHITE, rot=(0, 0.6, 0))
    ball((-0.5, 0.08, 0.06), 0.13, WHITE)
    ball((-0.42, -0.08, 0.0), 0.13, WHITE)


def honey():
    cyl((0, 0, 0.42), 0.42, 0.84, "#f2a81d")
    ball((0, 0, 0.42), (0.44, 0.44, 0.36), "#f7bd3a")
    cyl((0, 0, 0.9), 0.36, 0.14, "#f2a81d")
    cyl((0, 0, 1.02), 0.44, 0.16, "#fff1d6")
    cyl((0, 0, 1.12), 0.4, 0.06, "#d94a3a")
    box((0, -0.42, 0.42), (0.36, 0.04, 0.3), CREAM)


def horseshoe():
    n = 17
    for i in range(n):
        a = math.radians(-50 + i * (280 / (n - 1)))
        ball((math.cos(a) * 0.5, 0, 0.62 + math.sin(a) * 0.5), (0.13, 0.08, 0.13), "#9aa7b4")
    for i in (2, 5, 8, 11, 14):
        a = math.radians(-50 + i * (280 / (n - 1)))
        ball((math.cos(a) * 0.5, -0.07, 0.62 + math.sin(a) * 0.5), 0.045, "#55606b")


def hive():
    for i, (r, z) in enumerate(((0.56, 0.2), (0.6, 0.48), (0.54, 0.76), (0.42, 1.0), (0.26, 1.18))):
        ball((0, 0, z), (r, r, 0.2), "#f0c04a" if i % 2 else "#e3a92f")
    ball((0, -0.5, 0.3), (0.16, 0.1, 0.16), DARK)
    box((0, 0, 0.03), (1.3, 1.1, 0.08), WOOD)
    # a bee on its way home
    ball((0.62, -0.45, 1.05), (0.13, 0.1, 0.1), "#f7c531")
    ball((0.62, -0.45, 1.05), (0.045, 0.105, 0.105), "#222222")
    ball((0.6, -0.42, 1.17), (0.09, 0.02, 0.08), WHITE)


def coin():
    cyl((0, 0, 0.6), 0.6, 0.14, "#e0a21a", rot=(X, 0, 0.35))
    d = Vector((math.sin(0.35), -math.cos(0.35), 0))
    cyl(Vector((0, 0, 0.6)) + d * 0.045, 0.47, 0.08, "#ffd23f", rot=(X, 0, 0.35))
    for a in range(5):
        t = math.radians(90 + a * 72)
        ball(Vector((math.cos(t) * 0.2 * math.cos(0.35), math.cos(t) * 0.2 * math.sin(0.35), 0.6 + math.sin(t) * 0.2)) + d * 0.1, 0.09, "#fff0a8")
    ball(Vector((0, 0, 0.6)) + d * 0.1, 0.13, "#fff0a8")


def firewood():
    for x, z, y in ((-0.3, 0.2, 0), (0.3, 0.2, 0.05), (0, 0.62, 0.02)):
        cyl((x, y, z), 0.26, 1.0, "#8a5a2b", rot=(X, 0, 0))
        cyl((x, y - 0.5, z), 0.22, 0.03, "#e8c98f", rot=(X, 0, 0))
        cyl((x, y - 0.52, z), 0.1, 0.02, "#c9a05c", rot=(X, 0, 0))


def carrot():
    cyl((0, 0, 0.55), 0.04, 1.1, "#f57c1f", rot=(0, 0.5, 0), r2=0.3)
    for z in (0.35, 0.6, 0.85):
        torus((math.sin(0.5) * (z - 0.55), 0, 0.55 + math.cos(0.5) * (z - 0.55)), 0.07 + z * 0.2, 0.012, "#d9620f", rot=(0, 0.5, 0))
    top = Vector((math.sin(0.5) * 0.55, 0, 0.55 + math.cos(0.5) * 0.55))
    for ry, rx in ((0.2, 0), (0.9, 0.3), (0.5, -0.5), (0.0, 0.5)):
        ball(top + Vector((math.sin(ry) * 0.28, -rx * 0.3, math.cos(ry) * 0.28)), (0.09, 0.06, 0.32), "#4caf50", rot=(rx, ry, 0))


def market():
    box((0, 0, 0.32), (1.3, 0.7, 0.64), WOOD)
    box((0, -0.36, 0.5), (1.34, 0.06, 0.1), DARK)
    for sx in (-0.6, 0.6):
        cyl((sx, 0.3, 1.0), 0.05, 1.0, DARK)
        cyl((sx, -0.3, 0.95), 0.05, 0.7, DARK)
    for i in range(7):
        box((-0.63 + i * 0.21, -0.02, 1.42), (0.21, 0.95, 0.07), "#e5462f" if i % 2 == 0 else WHITE, rot=(0.38, 0, 0))
    for x, c in ((-0.4, "#e53935"), (-0.1, "#ff9f1c"), (0.2, "#7cc242"), (0.45, "#e53935")):
        ball((x, -0.15, 0.74), 0.14, c)


def pot():
    ball((0, 0, 0.5), (0.6, 0.6, 0.5), "#c9643a")
    cyl((0, 0, 0.9), 0.42, 0.14, "#c9643a", r2=0.48)
    torus((0, 0, 0.97), 0.47, 0.05, "#a84e2a")
    cyl((0, 0, 0.95), 0.43, 0.04, "#e5462f")
    for a in range(10):
        t = a * math.pi / 5
        ball((math.cos(t) * 0.585, math.sin(t) * 0.585, 0.55), (0.05, 0.05, 0.09), CREAM)
    for x, z, r in ((0.05, 1.3, 0.16), (-0.12, 1.58, 0.13), (0.1, 1.82, 0.1)):
        ball((x, 0, z), r, WHITE)


def scroll():
    cyl((0, 0, 0.6), 0.34, 1.0, CREAM, rot=(0, X, 0.0))
    box((0, -0.05, 0.3), (0.98, 0.04, 0.62), CREAM, rot=(-0.25, 0, 0))
    for sx in (-0.52, 0.52):
        cyl((sx, 0, 0.6), 0.38, 0.08, "#e0c08a", rot=(0, X, 0))
        ball((sx * 1.12, 0, 0.6), 0.1, WOOD)
    torus((0, 0, 0.6), 0.35, 0.045, "#e5462f", rot=(0, X, 0))
    for z in (0.42, 0.3, 0.18):
        box((0, -0.11 - (0.42 - z) * 0.24, z), (0.6, 0.02, 0.035), "#b89a6a", rot=(-0.25, 0, 0))


def basket():
    cyl((0, 0, 0.32), 0.42, 0.64, "#c8964e", r2=0.6)
    for z in (0.14, 0.32, 0.5):
        torus((0, 0, z), 0.44 + z * 0.27, 0.04, "#a8743e")
    torus((0, 0, 0.64), 0.6, 0.06, "#8a5a2b")
    torus((0, 0, 0.7), 0.56, 0.05, "#a8743e", rot=(X, 0, 0))
    for x, y, c, r in ((-0.25, -0.1, "#e53935", 0.22), (0.2, -0.15, "#ff9f1c", 0.2), (0.02, 0.22, "#7cc242", 0.24), (0.32, 0.18, "#e53935", 0.16)):
        ball((x, y, 0.72), r, c)


def hearts():
    def heart(at, s, color, rz):
        at = Vector(at)
        for sx in (-1, 1):
            ball(at + Vector((sx * 0.24 * s * math.cos(rz), sx * 0.24 * s * math.sin(rz), 0.2 * s)), 0.3 * s, color)
        cyl(at + Vector((0, 0, -0.16 * s)), 0.02, 0.62 * s, color, r2=0.46 * s)
    heart((-0.3, 0, 0.7), 1.0, "#e5462f", 0.0)
    heart((0.42, -0.2, 0.5), 0.7, "#ffc23d", 0.0)


def tractor():
    box((0, 0.1, 0.62), (0.7, 1.1, 0.46), "#e5462f")
    box((0, -0.62, 0.56), (0.6, 0.5, 0.34), "#e5462f")
    box((0, 0.42, 1.1), (0.66, 0.6, 0.56), "#bfe6ff")
    box((0, 0.42, 1.42), (0.78, 0.74, 0.08), "#b8301f")
    for sx in (-0.42, 0.42):
        cyl((sx, 0.42, 0.42), 0.42, 0.2, "#3a3a3a", rot=(0, X, 0))
        cyl((sx * 1.12, 0.42, 0.42), 0.2, 0.06, "#ffc23d", rot=(0, X, 0))
        cyl((sx, -0.62, 0.26), 0.26, 0.16, "#3a3a3a", rot=(0, X, 0))
        cyl((sx * 1.1, -0.62, 0.26), 0.12, 0.06, "#ffc23d", rot=(0, X, 0))
    cyl((0.2, -0.5, 1.0), 0.05, 0.5, "#5b3a1e")
    for sx in (-0.2, 0.2):
        ball((sx, -0.88, 0.6), 0.07, "#fff0a8")


def seedbag():
    ball((0, 0, 0.5), (0.5, 0.36, 0.5), "#d8b98a")
    cyl((0, 0, 0.98), 0.2, 0.12, "#d8b98a", r2=0.3)
    torus((0, 0, 0.94), 0.21, 0.04, "#8a5a2b")
    ball((0, -0.34, 0.5), (0.22, 0.04, 0.22), "#7cc242")
    for x, y, z in ((0.5, -0.3, 0.06), (0.62, -0.05, 0.06), (0.4, -0.5, 0.06), (-0.55, -0.35, 0.06)):
        ball((x, y, z), (0.07, 0.05, 0.05), "#e3a92f")
    # a sprout coming up beside it
    cyl((-0.62, -0.1, 0.2), 0.025, 0.4, "#4caf50")
    ball((-0.52, -0.1, 0.42), (0.14, 0.05, 0.07), "#7cc242", rot=(0, -0.5, 0))
    ball((-0.72, -0.1, 0.42), (0.14, 0.05, 0.07), "#7cc242", rot=(0, 0.5, 0))


def fuel():
    box((0, 0, 0.5), (0.7, 0.4, 0.9), "#e5462f")
    box((0.18, 0, 1.03), (0.2, 0.2, 0.16), "#b8301f")
    cyl((0.18, 0, 1.16), 0.1, 0.1, "#ffc23d")
    box((-0.18, 0, 1.05), (0.24, 0.12, 0.1), "#3a3a3a")
    box((0, -0.21, 0.5), (0.36, 0.03, 0.36), "#fff0a8")


def radio():
    box((0, 0, 0.5), (1.3, 0.5, 0.9), "#a8743e")
    box((0, -0.02, 0.5), (1.2, 0.5, 0.8), "#c9935a")
    cyl((-0.3, -0.27, 0.5), 0.3, 0.06, "#5b3a1e", rot=(X, 0, 0))
    cyl((-0.3, -0.3, 0.5), 0.24, 0.04, "#f0d9a8", rot=(X, 0, 0))
    for i in range(4):
        box((-0.3, -0.325, 0.32 + i * 0.12), (0.36 - abs(i - 1.5) * 0.08, 0.02, 0.03), "#8a5a2b")
    box((0.3, -0.27, 0.66), (0.44, 0.04, 0.2), "#fff0a8")
    box((0.22, -0.3, 0.66), (0.03, 0.02, 0.2), "#e5462f")
    for x in (0.16, 0.44):
        cyl((x, -0.29, 0.32), 0.09, 0.08, "#5b3a1e", rot=(X, 0, 0))
        cyl((x, -0.34, 0.32), 0.05, 0.04, "#ffc23d", rot=(X, 0, 0))
    cyl((0.5, 0.1, 1.3), 0.02, 0.8, "#9aa7b4", rot=(0, 0.35, 0))
    ball((0.64, 0.1, 1.68), 0.05, "#e5462f")
    # notes floating out of it
    for x, z in ((-0.75, 1.25), (-0.35, 1.5)):
        ball((x, -0.1, z), (0.1, 0.06, 0.08), "#e5462f")
        cyl((x + 0.08, -0.1, z + 0.16), 0.018, 0.32, "#e5462f")


ITEMS = dict(
    radio=radio, tractor=tractor, seedbag=seedbag, fuel=fuel,
    egg=egg, feather=feather, down=down, meat=meat, wool=wool, milk=milk, mushroom=mushroom, fish=fish, bone=bone,
    drumstick=drumstick, honey=honey, horseshoe=horseshoe, hive=hive, coin=coin, firewood=firewood,
    market=market, pot=pot, scroll=scroll, basket=basket, hearts=hearts,
)


def render(name, out, yaw=0.5, pitch=0.42, pad=1.1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.render.resolution_x = sc.render.resolution_y = SIZE
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    sh = sc.display.shading
    sh.light = "STUDIO"; sh.color_type = "MATERIAL"; sh.show_shadows = False
    sh.show_cavity = True; sh.cavity_type = "WORLD"; sh.cavity_ridge_factor = 0.4; sh.cavity_valley_factor = 0.6
    sh.show_object_outline = True; sh.object_outline_color = (0.29, 0.2, 0.15); sh.show_specular_highlight = False
    sc.display.render_aa = "16"
    (ITEMS.get(name) or globals()[name])()
    bpy.context.view_layer.update()
    lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
    for o in sc.objects:
        if o.type == "MESH":
            for c in o.bound_box:
                w = o.matrix_world @ Vector(c)
                lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    mid = (lo + hi) / 2
    cam_data = bpy.data.cameras.new("cam"); cam_data.type = "ORTHO"
    cam = bpy.data.objects.new("cam", cam_data); sc.collection.objects.link(cam); sc.camera = cam
    d = Vector((math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch)))
    cam.location = mid + d * 20
    cam.rotation_euler = (mid - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()
    inv = cam.matrix_world.inverted()
    xs, ys = [], []
    for x in (lo.x, hi.x):
        for y in (lo.y, hi.y):
            for z in (lo.z, hi.z):
                c = inv @ Vector((x, y, z)); xs.append(c.x); ys.append(c.y)
    cam_data.ortho_scale = max(max(xs) - min(xs), max(ys) - min(ys)) * pad
    cam_data.shift_x = ((max(xs) + min(xs)) / 2) / cam_data.ortho_scale
    cam_data.shift_y = ((max(ys) + min(ys)) / 2) / cam_data.ortho_scale
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)


made = []
for name in ITEMS:
    if ONLY and name not in ONLY:
        continue
    render(name, os.path.join(OUT, f"item-{name}.png"))
    made.append(name)
if not ONLY or "carrot" in ONLY:
    render("carrot", os.path.join(OUT, "crop-carrot.png"))
    made.append("carrot")
print("ITEMS", len(made), " ".join(made))
