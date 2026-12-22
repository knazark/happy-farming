# The khata as a proper model: rounded forms, a thatch that sags and layers, and soft shadow
# baked into the corners (ambient occlusion in vertex colours), so the game shows light an
# artist would paint rather than only what a real-time lamp can do.
#   Blender --background --factory-startup --python assets-src/toybox/khata.blender.py
# Blender axes: X right, -Y front (the door side), Z up. Exported Y-up: front becomes +Z.
import bpy, bmesh, math, os, random
from mathutils import Vector, noise

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "models", "khata.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(7)
MATS = {}
PARTS = []


def lin(c):
    return tuple(((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1,)


def mat(name, hexc):
    if name not in MATS:
        h = hexc.lstrip("#")
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        bsdf = m.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Base Color"].default_value = lin(tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
        bsdf.inputs["Roughness"].default_value = 1.0
        MATS[name] = m
    return MATS[name]


WALL = ("wall", "#fbf6ea"); CLAY = ("clay", "#c8693e"); STONE = ("stone", "#a39c92"); BLUE = ("blue", "#2f6fd0")
DEEP = ("deepblue", "#1f4fa3"); WOOD = ("wood", "#9a6a3c"); DARK = ("darkwood", "#5e3d22"); THATCH = ("thatch", "#e2b354")
THATCH_L = ("thatch_light", "#f0cd78"); GLASS = ("glass", "#35507a"); RED = ("red", "#d23b2e"); GOLD = ("gold", "#f2c14e")
WHITE = ("white", "#ffffff")


def keep(o, m):
    o.data.materials.append(mat(*m))
    for p in o.data.polygons:
        p.use_smooth = True
    PARTS.append(o)
    return o


def box(at, size, m, bevel=0.06, cuts=4, rot=None):
    """A box with rounded edges, cut finely enough for baked shadow to grade across its faces."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    o = bpy.context.object
    o.scale = size
    if rot:
        o.rotation_euler = rot
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if cuts:
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.subdivide(number_cuts=cuts)
        bpy.ops.object.mode_set(mode="OBJECT")
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL")
        b.width = bevel; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = math.radians(40)
        bpy.ops.object.modifier_apply(modifier="bevel")
    return keep(o, m)


def ball(at, r, m, seg=14):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2 + 2, location=at)
    o = bpy.context.object
    o.scale = (r, r, r) if isinstance(r, (int, float)) else r
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return keep(o, m)


def rod(a, b, r, m, r2=None, seg=10):
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=(b - a).length, location=(a + b) / 2)
    o = bpy.context.object
    o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    return keep(o, m)


def thatch(centre, half, ridge, z0, height, m, thick=0.3, tiers=5, nx=30, ny=24):
    """A hipped straw roof: fat, sagging at the eaves, laid in overlapping tiers with a ragged edge."""
    cx, cy = centre
    hx, hy = half
    bm = bmesh.new()
    grid = [[None] * (ny + 1) for _ in range(nx + 1)]
    for i in range(nx + 1):
        for j in range(ny + 1):
            x = -hx + 2 * hx * i / nx
            y = -hy + 2 * hy * j / ny
            # 0 on the ridge, 1 at the eave
            u = max(abs(y) / hy, max(0.0, (abs(x) - ridge) / (hx - ridge)))
            rise = (1 - u) ** 0.82
            step = (math.floor(u * tiers) / tiers - u) * 0.34          # each tier overhangs the next
            wobble = noise.noise(Vector((x * 1.7, y * 1.7, 0.3))) * 0.05
            ragged = (noise.noise(Vector((x * 4.0, y * 4.0, 2.0))) * 0.09 - 0.06) if u > 0.94 else 0
            z = z0 + height * rise + step + wobble + ragged - (u ** 3) * 0.1
            grid[i][j] = bm.verts.new((cx + x, cy + y, z))
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    me = bpy.data.meshes.new("thatch")
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("thatch", me)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    s = o.modifiers.new("solid", "SOLIDIFY"); s.thickness = thick; s.offset = -1
    bpy.ops.object.modifier_apply(modifier="solid")
    return keep(o, m)


def window(at, facing):
    """facing: unit vector the window looks along (in XY)."""
    at = Vector(at); n = Vector((facing[0], facing[1], 0)); side = Vector((-n.y, n.x, 0))
    yaw = math.atan2(n.x, -n.y)

    def b(off_side, off_up, off_out, size, m, bevel=0.02, cuts=0):
        box(at + side * off_side + Vector((0, 0, off_up)) + n * off_out, size, m, bevel=bevel, cuts=cuts, rot=(0, 0, yaw))

    b(0, 0, 0.02, (0.78, 0.1, 0.86), BLUE, 0.03)                 # frame
    b(0, 0, 0.05, (0.6, 0.08, 0.68), GLASS, 0.0)                  # glass
    b(0, 0, 0.075, (0.6, 0.05, 0.05), WHITE, 0.0)                 # cross
    b(0, 0, 0.075, (0.05, 0.05, 0.68), WHITE, 0.0)
    for sx in (-1, 1):
        b(sx * 0.56, 0, 0.04, (0.3, 0.07, 0.86), DEEP, 0.025)     # shutters
        b(sx * 0.56, 0.18, 0.085, (0.2, 0.03, 0.2), BLUE, 0.02)
        b(sx * 0.56, -0.18, 0.085, (0.2, 0.03, 0.2), BLUE, 0.02)
    b(0, -0.5, 0.1, (0.9, 0.2, 0.07), WOOD, 0.025)                # sill
    # painted flowers over the window
    for k, dx in enumerate((-0.26, 0, 0.26)):
        ball(at + side * dx + Vector((0, 0, 0.6 + (0.06 if k == 1 else 0))) + n * 0.03, 0.065, RED, 8)
    for dx in (-0.13, 0.13):
        ball(at + side * dx + Vector((0, 0, 0.58)) + n * 0.03, 0.04, ("leaf", "#4a9a3a"), 8)


# ---- body
box((0, 0, 0.15), (4.7, 3.5, 0.3), STONE, 0.1, 5)
box((0, 0, 0.42), (4.5, 3.3, 0.3), CLAY, 0.12, 5)                # призьба
box((0, 0, 1.42), (4.1, 2.9, 1.78), WALL, 0.16, 7)
box((0, 0, 0.68), (4.14, 2.94, 0.2), BLUE, 0.05, 5)              # the painted band along the bottom

# ---- roof
thatch((0, 0), (2.62, 2.02), 0.8, 2.2, 2.3, THATCH, tiers=4, nx=36, ny=30)
thatch((0, 0), (1.5, 0.95), 0.78, 3.72, 0.9, THATCH_L, thick=0.22, tiers=2, nx=18, ny=14)   # ridge cap
box((0, 0, 2.24), (4.4, 3.2, 0.12), DARK, 0.03, 3)                 # soffit
for x in (-0.75, -0.25, 0.25, 0.75):
    for sy in (-1, 1):
        rod((x, sy * 0.34, 4.18), (x, -sy * 0.3, 4.72), 0.035, DARK, seg=6)
# chimney
box((1.3, 0.6, 3.75), (0.52, 0.52, 1.3), WALL, 0.07, 3)
box((1.3, 0.6, 4.44), (0.66, 0.66, 0.14), CLAY, 0.05, 2)

# ---- door and porch (front is -Y)
DX, FY = -1.1, -1.46
box((DX, FY - 0.02, 1.3), (0.98, 0.1, 1.62), BLUE, 0.04, 2)       # frame
box((DX, FY - 0.06, 1.28), (0.8, 0.08, 1.46), DEEP, 0.05, 3)      # leaf
for dx in (-0.2, 0.2):
    box((DX + dx, FY - 0.105, 1.28), (0.03, 0.02, 1.36), BLUE, 0.0, 0)
ball((DX + 0.27, FY - 0.13, 1.22), 0.05, GOLD, 10)
for sx in (-0.66, 0.66):
    rod((DX + sx, FY - 0.78, 0.58), (DX + sx, FY - 0.78, 1.86), 0.075, WOOD, r2=0.06)
    box((DX + sx, FY - 0.78, 1.82), (0.26, 0.26, 0.08), DARK, 0.025, 0)
thatch((DX, FY - 0.5), (1.05, 0.85), 0.35, 1.82, 0.62, THATCH_L, thick=0.2, tiers=3, nx=16, ny=12)
box((DX, FY - 0.55, 0.5), (1.6, 1.05, 0.16), WOOD, 0.05, 3)       # porch floor
for i in range(5):
    box((DX - 0.64 + i * 0.32, FY - 0.55, 0.585), (0.012, 1.0, 0.01), DARK, 0.0, 0)
box((DX, FY - 1.22, 0.2), (1.15, 0.5, 0.16), STONE, 0.06, 2)      # step

# ---- windows
window((0.4, FY, 1.5), (0, -1))
window((1.45, FY, 1.5), (0, -1))
window((2.05, -0.2, 1.5), (1, 0))

# ---- a bench under the windows, and jugs drying on the prizba
box((0.92, FY - 0.52, 0.74), (1.45, 0.36, 0.08), WOOD, 0.03, 2)
for sx in (-0.52, 0.52):
    rod((0.92 + sx, FY - 0.52, 0.56), (0.92 + sx, FY - 0.52, 0.72), 0.09, DARK, r2=0.075, seg=8)
for x, s in ((2.0, 1.0), (1.72, 0.75)):
    ball((x, FY - 0.14, 0.57 + 0.19 * s), (0.17 * s, 0.17 * s, 0.2 * s), CLAY, 12)
    rod((x, FY - 0.14, 0.57 + 0.36 * s), (x, FY - 0.14, 0.57 + 0.47 * s), 0.07 * s, CLAY, r2=0.1 * s, seg=10)

# ---- one mesh
bpy.ops.object.select_all(action="DESELECT")
for o in PARTS:
    o.select_set(True)
bpy.context.view_layer.objects.active = PARTS[0]
bpy.ops.object.join()
house = bpy.context.object
house.name = "khata"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# ---- bake soft shadow into vertex colours, with the ground under it so the footing darkens
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
ground = bpy.context.object
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 48
attr = house.data.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
house.data.color_attributes.active_color = attr
house.data.color_attributes.render_color_index = 0
bpy.ops.object.select_all(action="DESELECT")
house.select_set(True)
bpy.context.view_layer.objects.active = house
if sc.world is None:
    sc.world = bpy.data.worlds.new("w")
bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
bpy.data.objects.remove(ground)

# ---- turn grey occlusion into painted light: lavender in the hollows, warm and bright in the open,
#      and a little darker towards the ground
top = max(v.co.z for v in house.data.vertices)
for loop in house.data.loops:
    c = attr.data[loop.index].color
    ao = max(0.0, min(1.0, c[0])) ** 1.5
    z = house.data.vertices[loop.vertex_index].co.z / top
    lift = 0.9 + 0.14 * z
    co = house.data.vertices[loop.vertex_index].co
    # straw is never one colour: streaks down the slope, a touch of sun and shade
    streak = 1.0 + noise.noise(Vector((co.x * 6.0, co.y * 6.0, co.z * 0.6))) * 0.1 if co.z > 2.15 else 1.0
    lift *= streak
    r = (0.44 + (1.0 - 0.44) * ao) * lift
    g = (0.38 + (0.99 - 0.38) * ao) * lift
    b = (0.66 + (0.96 - 0.66) * ao) * lift
    attr.data[loop.index].color = (min(r, 1.0), min(g, 1.0), min(b, 1.0), 1.0)

kw = dict(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True, export_apply=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color="ACTIVE", export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
print("KHATA", len(house.data.vertices), "verts", len(house.data.polygons), "faces", os.path.getsize(OUT) // 1024, "KB")
