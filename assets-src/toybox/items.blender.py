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


def cloud(z=0.75, color="#f3f7fb"):
    for x, y, zz, r in ((0, 0, z, 0.42), (0.45, 0, z - 0.06, 0.33), (-0.45, 0, z - 0.08, 0.3), (0.18, 0, z + 0.26, 0.3), (-0.2, 0, z + 0.2, 0.26)):
        ball((x, y, zz), (r, r * 0.8, r * 0.85), color)
    ball((0, 0, z - 0.2), (0.7, 0.3, 0.2), color)


def sun_at(at=(0, 0, 0.75), r=0.42):
    at = Vector(at)
    ball(at, (r, r * 0.6, r), "#ffc93a")
    ball(at + Vector((0, -r * 0.3, 0)), (r * 0.82, r * 0.5, r * 0.82), "#ffe27a")
    for a in range(10):
        t = a * math.tau / 10
        d = Vector((math.cos(t), 0, math.sin(t)))
        cyl(at + d * r * 1.45, r * 0.11, r * 0.42, "#ffb020", rot=(0, math.pi / 2 - t, 0), r2=r * 0.02)


def w_sunny():
    sun_at((0, 0, 0.75), 0.46)


def w_rainy():
    cloud(0.95, "#c9d6e6")
    for x in (-0.4, -0.05, 0.32):
        ball((x, -0.05, 0.3), (0.07, 0.07, 0.13), "#4aa3e8")
        cyl((x + 0.02, -0.05, 0.42), 0.055, 0.14, "#4aa3e8", rot=(0, 0.15, 0), r2=0.005)


def w_stormy():
    cloud(0.98, "#8b97ab")
    for a, b in (((0.12, -0.2, 0.68), (-0.14, -0.2, 0.38)), ((-0.14, -0.2, 0.38), (0.1, -0.2, 0.4)), ((0.1, -0.2, 0.4), (-0.12, -0.2, 0.02))):
        a, b = Vector(a), Vector(b)
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.09, radius2=0.05, depth=(b - a).length, location=(a + b) / 2)
        o = done(bpy.context.object, "#ffd23f")
        o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()


def w_snowy():
    cloud(0.95, "#e8f1fa")
    for x, z in ((-0.4, 0.32), (0.0, 0.2), (0.38, 0.34), (-0.18, 0.02), (0.22, 0.0)):
        ball((x, -0.05, z), 0.07, "#ffffff")


def s_spring():
    for a in range(5):
        t = a * math.tau / 5 + 0.3
        ball((math.cos(t) * 0.36, 0, 0.75 + math.sin(t) * 0.36), (0.3, 0.1, 0.3), "#ff9fc2")
        ball((math.cos(t) * 0.42, -0.06, 0.75 + math.sin(t) * 0.42), (0.16, 0.05, 0.16), "#ffd1e3")
    ball((0, -0.08, 0.75), (0.17, 0.1, 0.17), "#ffd23f")


def s_summer():
    for a in range(12):
        t = a * math.tau / 12
        ball((math.cos(t) * 0.5, 0, 0.75 + math.sin(t) * 0.5), (0.2, 0.06, 0.13), "#ffc93a", rot=(0, -t, 0))
    ball((0, -0.03, 0.75), (0.34, 0.12, 0.34), "#6b4226")
    ball((0, -0.1, 0.75), (0.26, 0.06, 0.26), "#8a5a2b")


def s_autumn():
    # a maple-ish leaf: five lobes on a stem
    for t, r in ((math.pi / 2, 0.42), (math.pi / 2 + 1.0, 0.34), (math.pi / 2 - 1.0, 0.34), (math.pi / 2 + 2.0, 0.24), (math.pi / 2 - 2.0, 0.24)):
        ball((math.cos(t) * r * 0.75, 0, 0.72 + math.sin(t) * r * 0.75), (0.2, 0.05, r * 0.72), "#f0711c", rot=(0, math.pi / 2 - t, 0))
    ball((0, 0, 0.7), (0.3, 0.06, 0.28), "#f59a2a")
    cyl((0.02, 0, 0.3), 0.03, 0.4, "#8a5a2b", rot=(0, 0.15, 0))


def s_winter():
    c = Vector((0, 0, 0.75))
    ball(c, 0.1, "#bfe6ff")
    for a in range(6):
        t = a * math.tau / 6 + math.pi / 2
        d = Vector((math.cos(t), 0, math.sin(t)))
        cyl(c + d * 0.3, 0.045, 0.6, "#8fd0ff", rot=(0, math.pi / 2 - t, 0))
        for s in (-1, 1):
            t2 = t + s * 0.8
            d2 = Vector((math.cos(t2), 0, math.sin(t2)))
            cyl(c + d * 0.36 + d2 * 0.1, 0.035, 0.22, "#8fd0ff", rot=(0, math.pi / 2 - t2, 0))
        ball(c + d * 0.6, 0.06, "#e8f6ff")


def u_moon():
    # a crescent: one disc with another bitten out of it
    moon = ball((0, 0, 0.75), (0.52, 0.2, 0.52), "#ffe27a")
    bite = ball((0.26, 0, 0.9), (0.46, 0.4, 0.46), "#ffe27a")
    cut = moon.modifiers.new("cut", "BOOLEAN")
    cut.object = bite
    cut.operation = "DIFFERENCE"
    bpy.context.view_layer.objects.active = moon
    bpy.ops.object.modifier_apply(modifier="cut")
    bpy.data.objects.remove(bite)
    for x, z in ((0.42, 1.1), (0.6, 0.62), (0.2, 0.72)):
        ball((x, 0, z), 0.055, "#fff0a8")


def u_sun():
    sun_at((0, 0, 0.75), 0.4)


def speaker(on=True):
    box((-0.3, 0, 0.75), (0.3, 0.3, 0.36), "#8a5a2b")
    cyl((0.02, 0, 0.75), 0.2, 0.5, "#a8743e", rot=(0, X, 0), r2=0.46)
    cyl((0.28, 0, 0.75), 0.44, 0.04, "#5b3a1e", rot=(0, X, 0))
    if on:
        for r in (0.3, 0.5):
            for a in range(7):
                t = (a - 3) * 0.26
                ball((0.42 + math.cos(t) * r, 0, 0.75 + math.sin(t) * r), 0.05, "#58a52c")
    else:
        for s in (-1, 1):
            box((0.72, -0.02, 0.75), (0.5, 0.08, 0.09), "#e5462f", rot=(0, s * math.pi / 4, 0))


def u_sound_on():
    speaker(True)


def u_sound_off():
    speaker(False)


def u_star():
    c = Vector((0, 0, 0.75))
    ball(c, (0.3, 0.14, 0.3), "#ffd23f")
    for a in range(5):
        t = a * math.tau / 5 + math.pi / 2
        d = Vector((math.cos(t), 0, math.sin(t)))
        cyl(c + d * 0.38, 0.2, 0.5, "#ffc93a", rot=(0, math.pi / 2 - t, 0), r2=0.01)
    ball(c + Vector((-0.08, -0.12, 0.1)), (0.1, 0.04, 0.08), "#fff0a8")


def u_lock():
    box((0, 0, 0.42), (0.8, 0.3, 0.64), "#ffc23d")
    torus((0, 0, 0.82), 0.26, 0.075, "#9aa3ad", rot=(X, 0, 0))
    ball((0, -0.16, 0.46), 0.09, "#5b3a1e")
    box((0, -0.16, 0.34), (0.07, 0.04, 0.16), "#5b3a1e")


HUD_ICONS = {
    "weather-sunny": w_sunny, "weather-rainy": w_rainy, "weather-stormy": w_stormy, "weather-snowy": w_snowy,
    "season-spring": s_spring, "season-summer": s_summer, "season-autumn": s_autumn, "season-winter": s_winter,
    "ui-moon": u_moon, "ui-sun": u_sun, "ui-sound-on": u_sound_on, "ui-sound-off": u_sound_off, "ui-star": u_star, "ui-lock": u_lock,
}


ITEMS = dict(
    radio=radio, tractor=tractor, seedbag=seedbag, fuel=fuel,
    egg=egg, feather=feather, down=down, meat=meat, wool=wool, milk=milk, mushroom=mushroom, fish=fish, bone=bone,
    drumstick=drumstick, honey=honey, horseshoe=horseshoe, hive=hive, coin=coin, firewood=firewood,
    market=market, pot=pot, scroll=scroll, basket=basket, hearts=hearts,
)


# ---------------------------------------------------------------- dishes and crafted things
def wedge(at, r, h, color, turn=0.0):
    """A triangular block: a slice of cake, a wedge of cheese."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=3, radius=r, depth=h, location=at)
    o = done(bpy.context.object, color, (0, 0, turn))
    for p in o.data.polygons:
        p.use_smooth = False
    return o


def plate(r=0.62, color="#fff6e6"):
    cyl((0, 0, 0.03), r, 0.06, color, r2=r * 1.12)
    cyl((0, 0, 0.065), r * 0.78, 0.02, "#f3e3c4")


def bowl(content, r=0.55, clay="#c9643a"):
    cyl((0, 0, 0.24), r * 0.6, 0.48, clay, r2=r)
    torus((0, 0, 0.48), r, 0.05, "#a84e2a")
    cyl((0, 0, 0.46), r * 0.92, 0.04, content)
    for a in range(8):
        t = a * math.tau / 8
        ball((math.cos(t) * r * 0.86, math.sin(t) * r * 0.86, 0.3), (0.05, 0.05, 0.08), CREAM)


def jar(content, lid, cloth=None, r=0.4):
    cyl((0, 0, 0.42), r, 0.84, content)
    ball((0, 0, 0.42), (r * 1.05, r * 1.05, 0.36), content)
    cyl((0, 0, 0.9), r * 0.86, 0.14, content)
    if cloth:
        cyl((0, 0, 1.0), r * 1.12, 0.1, cloth, r2=r * 0.95)
        cyl((0, 0, 1.08), r * 0.95, 0.08, cloth)
        torus((0, 0, 0.98), r * 0.92, 0.03, lid)
    else:
        cyl((0, 0, 1.02), r * 1.05, 0.16, lid)
    box((0, -r - 0.02, 0.42), (r * 0.9, 0.04, 0.3), CREAM)


def pie(filling, crust="#dca45c", lattice=False, r=0.6):
    cyl((0, 0, 0.12), r * 0.8, 0.24, crust, r2=r)
    cyl((0, 0, 0.25), r * 0.9, 0.05, filling)
    for a in range(14):
        t = a * math.tau / 14
        ball((math.cos(t) * r * 0.95, math.sin(t) * r * 0.95, 0.25), 0.085, crust)
    if lattice:
        for k in (-0.3, 0, 0.3):
            box((k, 0, 0.29), (0.1, r * 1.7, 0.04), crust)
            box((0, k, 0.31), (r * 1.7, 0.1, 0.04), crust)


def bottle(glass, label, cork="#c9a05c"):
    cyl((0, 0, 0.42), 0.26, 0.84, glass)
    cyl((0, 0, 0.98), 0.26, 0.3, glass, r2=0.1)
    cyl((0, 0, 1.25), 0.1, 0.26, glass)
    cyl((0, 0, 1.42), 0.085, 0.1, cork)
    cyl((0, 0, 0.45), 0.268, 0.36, label)


def glass(drink, straw="#e5462f"):
    # the drink is what you see; the glass shows as a clear band above it and a rim
    cyl((0, 0, 0.42), 0.26, 0.84, drink, r2=0.335)
    cyl((0, 0, 0.92), 0.335, 0.16, "#e8f6ff", r2=0.36)
    torus((0, 0, 1.0), 0.36, 0.025, "#ffffff")
    cyl((0, 0, 0.845), 0.33, 0.02, drink)
    cyl((0.12, 0, 0.95), 0.03, 1.0, straw, rot=(0, 0.25, 0))


def d_bread():
    ball((0, 0, 0.36), (0.8, 0.42, 0.36), "#c98a45")
    ball((0, 0, 0.42), (0.74, 0.36, 0.33), "#dca45c")
    for x in (-0.36, 0, 0.36):
        box((x, 0, 0.72 - abs(x) * 0.12), (0.06, 0.5, 0.05), "#f3d9a4", rot=(0, 0, 0.5))


def d_salad():
    bowl("#7cc242")
    for x, y, c in ((0.15, -0.1, "#e53935"), (-0.2, 0.12, "#e53935"), (0.05, 0.25, "#ffd23f"), (-0.1, -0.25, "#ffffff"), (0.3, 0.15, "#4caf50"), (-0.32, -0.08, "#4caf50")):
        ball((x, y, 0.52), (0.13, 0.13, 0.07), c)


def d_cake():
    plate()
    cyl((0, 0, 0.32), 0.5, 0.5, "#f6dcae")
    cyl((0, 0, 0.6), 0.52, 0.1, "#ff9fc2")
    for a in range(8):
        t = a * math.tau / 8
        ball((math.cos(t) * 0.5, math.sin(t) * 0.5, 0.52), (0.09, 0.09, 0.13), "#ff9fc2")
        ball((math.cos(t) * 0.36, math.sin(t) * 0.36, 0.7), 0.07, "#e53935")
    cyl((0, 0, 0.82), 0.03, 0.3, "#fff0a8")
    ball((0, 0, 1.02), (0.05, 0.05, 0.09), "#ff9f1c")


def d_sweater():
    box((0, 0, 0.55), (0.8, 0.3, 0.85), "#d94a3a")
    for sx in (-1, 1):
        cyl((sx * 0.56, 0, 0.62), 0.17, 0.78, "#d94a3a", rot=(0, sx * 0.5, 0))
        cyl((sx * 0.74, 0, 0.3), 0.18, 0.14, "#fff6e6", rot=(0, sx * 0.5, 0))
    torus((0, 0, 0.98), 0.2, 0.07, "#fff6e6")
    box((0, 0, 0.16), (0.82, 0.32, 0.12), "#fff6e6")
    for x in (-0.24, 0, 0.24):
        ball((x, -0.16, 0.62), (0.08, 0.02, 0.08), "#fff6e6")


def d_butter():
    plate(0.7)
    box((0.05, 0, 0.24), (0.9, 0.5, 0.34), "#ffe27a")
    box((-0.52, -0.08, 0.13), (0.12, 0.5, 0.12), "#ffe27a", rot=(0, 0.5, 0.25))


def d_cheese():
    wedge((0, 0, 0.3), 0.7, 0.5, "#ffc93a", 0.5)
    wedge((0, 0, 0.56), 0.7, 0.03, "#ffe27a", 0.5)
    for x, y, z, r in ((0.2, -0.33, 0.3, 0.09), (-0.1, -0.3, 0.42, 0.06), (0.36, -0.2, 0.18, 0.06), (0.05, 0.1, 0.58, 0.1), (-0.2, -0.05, 0.58, 0.06)):
        ball((x, y, z), r, "#e0a21a")


def d_pickle():
    jar("#a9d86e", "#8a5a2b", cloth="#e5462f")
    for x, y in ((-0.14, -0.2), (0.14, -0.22), (0, 0.1)):
        ball((x, y, 0.42), (0.1, 0.1, 0.3), "#4f9a26")


def d_truffle_oil():
    bottle("#b9c24a", "#fff6e6")
    ball((0.45, -0.2, 0.14), (0.2, 0.2, 0.14), "#5b3a1e")
    ball((0.62, 0.05, 0.1), (0.14, 0.14, 0.1), "#6b4a2a")


def d_meat_pie():
    pie("#b8733a", lattice=False)
    for a in range(3):
        t = a * math.tau / 3
        box((math.cos(t) * 0.16, math.sin(t) * 0.16, 0.29), (0.26, 0.05, 0.03), "#8a5a2b", rot=(0, 0, t))
    for x, z, r in ((0.0, 0.6, 0.1), (0.1, 0.82, 0.08)):
        ball((x, 0, z), r, WHITE)


def d_jam():
    jar("#c62828", "#8a5a2b", cloth="#fff6e6")
    ball((0.55, -0.15, 0.12), 0.12, "#c62828")
    ball((0.72, 0.05, 0.1), 0.1, "#e53935")


def d_pizza():
    cyl((0, 0, 0.05), 0.75, 0.1, "#dca45c")
    cyl((0, 0, 0.11), 0.66, 0.03, "#e5462f")
    cyl((0, 0, 0.13), 0.62, 0.02, "#ffd97a")
    for a in range(6):
        t = a * math.tau / 6 + 0.3
        cyl((math.cos(t) * 0.38, math.sin(t) * 0.38, 0.15), 0.11, 0.03, "#c62828")
    for a in range(5):
        t = a * math.tau / 5
        ball((math.cos(t) * 0.18, math.sin(t) * 0.18, 0.15), (0.07, 0.04, 0.02), "#4caf50")


def d_borscht():
    bowl("#b71c1c")
    ball((0.05, 0.0, 0.5), (0.2, 0.18, 0.07), WHITE)
    for x, y in ((-0.25, 0.15), (0.28, -0.18), (-0.1, -0.28)):
        ball((x, y, 0.5), (0.07, 0.03, 0.02), "#4caf50")
    cyl((0.55, -0.35, 0.3), 0.03, 0.9, "#c9a05c", rot=(0.5, 0.6, 0))


def d_juice():
    glass("#ff9f1c")
    cyl((-0.3, 0, 1.0), 0.2, 0.05, "#ffd23f", rot=(X, 0, 0.3))


def d_pirozhki():
    plate(0.75)
    for x, y, t in ((-0.3, -0.1, 0.3), (0.28, -0.05, -0.4), (0, 0.28, 1.2)):
        ball((x, y, 0.22), (0.34, 0.2, 0.16), "#dca45c", rot=(0, 0, t))
        ball((x, y, 0.3), (0.26, 0.12, 0.1), "#e9bb78", rot=(0, 0, t))


def d_gourmet_dish():
    plate(0.75)
    ball((0, 0, 0.1), (0.6, 0.6, 0.55), "#cfd6de")
    cyl((0, 0, 0.1), 0.64, 0.06, "#aeb7c2")
    ball((0, 0, 0.7), 0.09, "#aeb7c2")


def d_ratatouille():
    cyl((0, 0, 0.14), 0.62, 0.28, "#3a3a3a", r2=0.7)
    cyl((0, 0, 0.27), 0.64, 0.04, "#e5462f")
    cols = ["#6a1b9a", "#ffd23f", "#e53935", "#7cc242"]
    for a in range(16):
        t = a * math.tau / 16
        cyl((math.cos(t) * 0.42, math.sin(t) * 0.42, 0.34), 0.15, 0.05, cols[a % 4], rot=(0.5, 0, t))
    for a in range(6):
        t = a * math.tau / 6
        cyl((math.cos(t) * 0.14, math.sin(t) * 0.14, 0.36), 0.12, 0.05, cols[(a + 1) % 4], rot=(0.5, 0, t))
    box((0.95, 0, 0.24), (0.6, 0.1, 0.06), "#5b3a1e")


def d_smoothie():
    glass("#ff8fb5", straw="#4a90d9")
    ball((-0.22, -0.1, 1.02), 0.11, "#d81b60")
    ball((-0.05, 0.12, 1.0), 0.08, "#3949ab")


def d_farmer_pie():
    pie("#e8c27a", crust="#c98a45", lattice=True, r=0.72)


def d_royal_feast():
    plate(0.8, "#ffd23f")
    cyl((0, 0, 0.28), 0.42, 0.36, "#ffc93a")
    for a in range(6):
        t = a * math.tau / 6
        cyl((math.cos(t) * 0.4, math.sin(t) * 0.4, 0.58), 0.1, 0.3, "#ffc93a", r2=0.01)
        ball((math.cos(t) * 0.4, math.sin(t) * 0.4, 0.75), 0.05, "#e53935" if a % 2 else "#4a90d9")
        ball((math.cos(t + 0.52) * 0.43, math.sin(t + 0.52) * 0.43, 0.26), 0.06, "#e53935" if a % 2 else "#7cc242")
    ball((0, 0, 0.38), (0.36, 0.36, 0.2), "#b71c1c")


def d_golden_honey():
    jar("#ffc93a", "#e0a21a")
    for a in range(5):
        t = math.radians(90 + a * 72)
        ball((math.cos(t) * 0.13, -0.47, 0.42 + math.sin(t) * 0.13), 0.05, "#fff0a8")
    ball((0, 0, 1.2), 0.11, "#fff0a8")


def d_honey_cake():
    plate(0.7)
    for i in range(4):
        wedge((0, 0, 0.14 + i * 0.16), 0.55, 0.1, "#c98a45", 0.5)
        wedge((0, 0, 0.22 + i * 0.16), 0.55, 0.06, "#fff0c8", 0.5)
    wedge((0, 0, 0.77), 0.55, 0.04, "#8a5a2b", 0.5)
    ball((0, 0.05, 0.85), 0.08, "#ffc93a")


def d_roast_turkey():
    plate(0.85)
    ball((0, 0, 0.36), (0.58, 0.44, 0.34), "#b8672b")
    ball((0, 0, 0.44), (0.5, 0.36, 0.28), "#cf8440")
    for sy in (-1, 1):
        ball((0.42, sy * 0.3, 0.34), (0.2, 0.16, 0.16), "#b8672b")
        cyl((0.66, sy * 0.38, 0.42), 0.04, 0.26, WHITE, rot=(0, 1.1, sy * 0.5))
        ball((0.78, sy * 0.44, 0.48), 0.07, WHITE)
    for x, y in ((-0.6, -0.3), (-0.62, 0.25), (-0.3, -0.55), (0.1, 0.58)):
        ball((x, y, 0.12), 0.12, "#7cc242")
    ball((-0.45, 0.5, 0.12), 0.1, "#e53935")


def d_down_pillow():
    ball((0, 0, 0.26), (0.72, 0.52, 0.26), WHITE)
    for sx in (-1, 1):
        for sy in (-1, 1):
            ball((sx * 0.62, sy * 0.44, 0.22), 0.12, WHITE)
    for x in (-0.3, 0, 0.3):
        box((x, 0, 0.5 - abs(x) * 0.16), (0.07, 0.9, 0.02), "#8fc7ff")
    ball((0.6, -0.5, 0.08), (0.14, 0.04, 0.06), "#dfe9f3", rot=(0, 0, 0.5))


def d_horse_carriage():
    box((0, 0, 0.55), (1.0, 0.6, 0.3), "#a8743e")
    box((0, 0, 0.74), (1.06, 0.66, 0.08), "#8a5a2b")
    box((-0.3, 0, 0.95), (0.4, 0.56, 0.34), "#e5462f")
    for sy in (-1, 1):
        cyl((-0.1, sy * 0.36, 0.34), 0.34, 0.07, "#5b3a1e", rot=(X, 0, 0))
        cyl((-0.1, sy * 0.4, 0.34), 0.1, 0.05, "#ffc23d", rot=(X, 0, 0))
        cyl((0.95, sy * 0.24, 0.5), 0.03, 0.9, "#8a5a2b", rot=(0, X, 0))


def d_campfire():
    for a in range(5):
        t = a * math.tau / 5
        cyl((math.cos(t) * 0.3, math.sin(t) * 0.3, 0.16), 0.11, 0.7, "#8a5a2b", rot=(0.9, 0, t + X))
    for a in range(7):
        t = a * math.tau / 7
        ball((math.cos(t) * 0.62, math.sin(t) * 0.62, 0.08), (0.13, 0.11, 0.09), "#9aa3ad")
    cyl((0, 0, 0.55), 0.32, 0.8, "#ff7a1c", r2=0.02)
    cyl((0.08, 0.02, 0.5), 0.2, 0.6, "#ffd23f", r2=0.02)
    cyl((-0.16, 0.05, 0.42), 0.16, 0.45, "#ff9f1c", r2=0.02)


def d_warm_scarf():
    torus((0, 0, 0.5), 0.36, 0.17, "#d94a3a", rot=(0.25, 0, 0))
    for x, rz in ((-0.14, 0.12), (0.16, -0.15)):
        box((x, -0.36, 0.1), (0.26, 0.12, 0.7), "#d94a3a", rot=(0.15, 0, rz))
        for z in (-0.02, 0.2):
            box((x, -0.43 + (z * 0.12), z), (0.27, 0.125, 0.08), "#fff6e6", rot=(0.15, 0, rz))


def d_wooden_chest():
    box((0, 0, 0.3), (1.0, 0.6, 0.6), "#a8743e")
    cyl((0, 0, 0.6), 0.3, 1.0, "#b88a52", rot=(0, X, 0))
    for x in (-0.36, 0.36):
        box((x, 0, 0.3), (0.09, 0.63, 0.62), "#5b3a1e")
        torus((x, 0, 0.6), 0.3, 0.045, "#5b3a1e", rot=(0, X, 0))
    box((0, -0.31, 0.52), (0.16, 0.05, 0.2), "#ffc23d")


def d_pumpkin_soup():
    bowl("#ff9f1c")
    torus((0, 0, 0.49), 0.22, 0.03, CREAM)
    for x, y in ((0.1, 0.05), (-0.08, -0.06), (0.0, 0.12)):
        ball((x, y, 0.5), (0.05, 0.03, 0.015), "#7cc242")


def d_pumpkin_pie():
    pie("#f57c1f")
    ball((0, 0, 0.32), (0.16, 0.16, 0.1), WHITE)
    ball((0, 0, 0.42), 0.07, WHITE)


def d_cherry_pie():
    pie("#b71c1c", lattice=True)
    for x, y in ((0.15, 0.15), (-0.15, -0.15)):
        ball((x, y, 0.36), 0.08, "#e53935")


def d_wine():
    bottle("#2f5d3a", "#fff6e6")
    cyl((0, 0, 0.5), 0.27, 0.12, "#b71c1c")
    for i, (x, y, z) in enumerate(((0.5, -0.2, 0.12), (0.66, -0.05, 0.12), (0.5, 0.0, 0.12), (0.58, -0.12, 0.28), (0.72, -0.24, 0.12))):
        ball((x, y, z), 0.11, "#6a1b9a")


def d_fruit_basket():
    basket()
    ball((-0.05, -0.05, 0.92), 0.17, "#ffab91")
    ball((0.2, 0.1, 0.9), 0.12, "#6a1b9a")


def d_peach_compote():
    jar("#ffd9a8", "#8a5a2b", cloth="#ffd23f")
    for x, y, z in ((-0.12, -0.24, 0.3), (0.14, -0.22, 0.52), (-0.05, -0.2, 0.7)):
        ball((x, y, z), 0.13, "#ff8a5c")


def d_grape_juice():
    glass("#7b1fa2", straw="#ffd23f")
    for x, y, z in ((0.55, -0.1, 0.1), (0.7, 0.05, 0.1), (0.6, 0.1, 0.24)):
        ball((x, y, z), 0.1, "#6a1b9a")


def d_grand_feast():
    cyl((0, 0, 0.04), 1.0, 0.08, "#a8743e")
    cyl((0, 0, 0.09), 0.95, 0.03, "#fff6e6")
    ball((-0.3, 0.1, 0.36), (0.4, 0.32, 0.26), "#b8672b")
    cyl((0.42, 0.32, 0.2), 0.3, 0.2, "#dca45c", r2=0.36)
    cyl((0.42, 0.32, 0.31), 0.32, 0.03, "#b71c1c")
    cyl((0.5, -0.4, 0.42), 0.1, 0.66, "#2f5d3a")
    cyl((0.5, -0.4, 0.82), 0.04, 0.2, "#2f5d3a")
    for x, y, c in ((-0.1, -0.55, "#e53935"), (0.12, -0.6, "#ffd23f"), (-0.6, -0.4, "#7cc242"), (-0.72, 0.3, "#6a1b9a")):
        ball((x, y, 0.2), 0.12, c)


DISHES = {k[2:]: v for k, v in list(globals().items()) if k.startswith("d_") and callable(v)}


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
    (ITEMS.get(name) or DISHES.get(name) or HUD_ICONS.get(name) or globals()[name])()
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
for name in HUD_ICONS:
    if ONLY and name not in ONLY and "hud" not in ONLY:
        continue
    # seen straight on, like a badge
    render(name, os.path.join(OUT, f"{name}.png"), yaw=0.18, pitch=0.12)
    made.append(name)
for name in DISHES:
    if ONLY and name not in ONLY and "dishes" not in ONLY:
        continue
    render(name, os.path.join(OUT, f"dish-{name}.png"))
    made.append(name)
if not ONLY or "carrot" in ONLY:
    render("carrot", os.path.join(OUT, "crop-carrot.png"))
    made.append("carrot")
print("ITEMS", len(made), " ".join(made))
