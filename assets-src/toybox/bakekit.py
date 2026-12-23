# Shared tools for the baked buildings: rounded primitives, thatch, and the step that bakes soft
# shadow into vertex colours and writes a GLB. Used by farmstead.blender.py.
import bpy, bmesh, math, os
from mathutils import Vector, noise

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
MODELS = os.path.join(ROOT, "public", "models")
MATS = {}
PARTS = []


def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    PARTS.clear()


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


WALL = ("wall", "#fbf6ea"); CLAY = ("clay", "#c8693e"); STONE = ("stone", "#a39c92"); STONE_D = ("stone_dark", "#8b8279")
BLUE = ("blue", "#2f6fd0"); DEEP = ("deepblue", "#1f4fa3"); WOOD = ("wood", "#9a6a3c"); DARK = ("darkwood", "#5e3d22")
PLANK = ("plank", "#b07d48"); THATCH = ("thatch", "#e2b354"); THATCH_L = ("thatch_light", "#f0cd78"); HOLE = ("hole", "#33211a")
LEAF = ("leaf", "#ffffff"); BARK = ("bark", "#6b4a35"); STRAW = ("thatch_stack", "#e2b354"); STRAW_D = ("thatch_stack_dark", "#c99a3f")
BERRY = ("berry", "#d50000"); BLOSSOM = ("blossom", "#ffffff"); BURLAP = ("burlap", "#e8cf9c"); RED = ("red", "#c62828"); BLACK = ("black", "#2a2320"); BEDSOIL = ("bedsoil", "#5a3d28"); STEM = ("stem", "#4caf50")
WATER = ("water", "#1d2a33"); SAIL = ("sail", "#f3e7c9"); MOUND = ("mound", "#8fbf4a"); GLASS = ("glass", "#cfe9f8")


def keep(o, m):
    o.data.materials.append(mat(*m))
    for p in o.data.polygons:
        p.use_smooth = True
    PARTS.append(o)
    return o


def box(at, size, m, bevel=0.06, cuts=4, rot=None):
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


def rod(a, b, r, m, r2=None, seg=10, rings=0, bevel=0.0):
    """A round bar from a to b; `rings` cuts it along its length so baked shadow can grade."""
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=(b - a).length, location=(a + b) / 2)
    o = bpy.context.object
    o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    if rings:
        bpy.ops.object.mode_set(mode="EDIT")
        bm = bmesh.from_edit_mesh(o.data)
        side = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-4]
        bmesh.ops.subdivide_edges(bm, edges=side, cuts=rings)
        bmesh.update_edit_mesh(o.data)
        bpy.ops.object.mode_set(mode="OBJECT")
    if bevel:
        bv = o.modifiers.new("bevel", "BEVEL")
        bv.width = bevel; bv.segments = 2; bv.limit_method = "ANGLE"; bv.angle_limit = math.radians(50)
        bpy.ops.object.modifier_apply(modifier="bevel")
    return keep(o, m)


def torus(at, R, r, m, rot=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=24, minor_segments=8, location=at)
    o = bpy.context.object
    if rot:
        o.rotation_euler = rot
    return keep(o, m)


def thatch(centre, half, ridge, z0, height, m, thick=0.3, tiers=5, nx=30, ny=24, turn=0.0):
    """A hipped straw roof: fat, sagging at the eaves, laid in overlapping tiers with a ragged edge."""
    cx, cy = centre
    hx, hy = half
    bm = bmesh.new()
    grid = [[None] * (ny + 1) for _ in range(nx + 1)]
    for i in range(nx + 1):
        for j in range(ny + 1):
            x = -hx + 2 * hx * i / nx
            y = -hy + 2 * hy * j / ny
            u = max(abs(y) / hy, max(0.0, (abs(x) - ridge) / max(hx - ridge, 1e-3)))
            rise = (1 - u) ** 0.82
            step = (math.floor(u * tiers) / tiers - u) * 0.34 * min(1.0, height / 2.0 + 0.35)
            wobble = noise.noise(Vector((x * 1.7 + cx, y * 1.7 + cy, 0.3))) * 0.05
            ragged = (noise.noise(Vector((x * 4.0, y * 4.0, 2.0))) * 0.09 - 0.06) if u > 0.94 else 0
            z = z0 + height * rise + step + wobble + ragged - (u ** 3) * 0.1
            grid[i][j] = bm.verts.new((x, y, z))
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    me = bpy.data.meshes.new("thatch")
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("thatch", me)
    bpy.context.scene.collection.objects.link(o)
    o.location = (cx, cy, 0)
    o.rotation_euler = (0, 0, turn)
    bpy.context.view_layer.objects.active = o
    s = o.modifiers.new("solid", "SOLIDIFY"); s.thickness = thick; s.offset = -1
    bpy.ops.object.modifier_apply(modifier="solid")
    return keep(o, m)


def blob(balls, m, voxel=0.09):
    """Several balls melted into one soft lump (a tree crown, a bush)."""
    made = []
    for at, r in balls:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=at)
        o = bpy.context.object
        o.scale = (r, r, r * 0.92)
        made.append(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in made:
        o.select_set(True)
    bpy.context.view_layer.objects.active = made[0]
    bpy.ops.object.join()
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new("remesh", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel
    bpy.ops.object.modifier_apply(modifier="remesh")
    sm = o.modifiers.new("smooth", "SMOOTH"); sm.iterations = 6; sm.factor = 0.6
    bpy.ops.object.modifier_apply(modifier="smooth")
    d = o.modifiers.new("dec", "DECIMATE"); d.ratio = 0.35
    bpy.ops.object.modifier_apply(modifier="dec")
    return keep(o, m)


def lathe(profile, m, seg=28, wobble=0.04, seed=0.0):
    """A shape turned about Z from (radius, height) pairs, bottom to top, a little uneven."""
    bm = bmesh.new()
    rows = []
    for k, (r, z) in enumerate(profile):
        row = []
        for i in range(seg):
            a = i / seg * math.tau
            n = noise.noise(Vector((math.cos(a) * 2.2 + seed, math.sin(a) * 2.2, z * 2.0))) * wobble
            row.append(bm.verts.new((math.cos(a) * (r + n), math.sin(a) * (r + n), z + n * 0.5)))
        rows.append(row)
    for k in range(len(rows) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((rows[k][i], rows[k][j], rows[k + 1][j], rows[k + 1][i]))
    bm.faces.new(rows[-1])
    me = bpy.data.meshes.new("lathe")
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("lathe", me)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    return keep(o, m)


def join(name, origin=None):
    """Joins everything built since the last join into one object."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in PARTS:
        o.select_set(True)
    bpy.context.view_layer.objects.active = PARTS[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if origin is not None:
        bpy.context.scene.cursor.location = origin
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    PARTS.clear()
    return obj


def bake_and_export(objs, filename, straw_above=None):
    """Bakes ambient occlusion into each object's vertex colours, paints it into soft light, writes the GLB."""
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
    ground = bpy.context.object
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 48
    if sc.world is None:
        sc.world = bpy.data.worlds.new("w")
    top = max((o.matrix_world @ v.co).z for o in objs for v in o.data.vertices)
    for o in objs:
        attr = o.data.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
        o.data.color_attributes.active_color = attr
        o.data.color_attributes.render_color_index = 0
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    bpy.data.objects.remove(ground)
    for o in objs:
        attr = o.data.color_attributes["Col"]
        for loop in o.data.loops:
            c = attr.data[loop.index].color
            ao = max(0.0, min(1.0, c[0])) ** 1.5
            co = o.matrix_world @ o.data.vertices[loop.vertex_index].co
            lift = 0.9 + 0.14 * (co.z / top)
            if straw_above is not None and co.z > straw_above:
                lift *= 1.0 + noise.noise(Vector((co.x * 6.0, co.y * 6.0, co.z * 0.6))) * 0.1
            attr.data[loop.index].color = (
                min((0.44 + 0.56 * ao) * lift, 1.0), min((0.38 + 0.61 * ao) * lift, 1.0), min((0.66 + 0.30 * ao) * lift, 1.0), 1.0)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    out = os.path.join(MODELS, filename)
    kw = dict(filepath=out, export_format="GLB", use_selection=True, export_yup=True, export_apply=True)
    try:
        bpy.ops.export_scene.gltf(**kw, export_vertex_color="ACTIVE", export_all_vertex_colors=False)
    except TypeError:
        bpy.ops.export_scene.gltf(**kw)
    print("BAKED", filename, sum(len(o.data.vertices) for o in objs), "verts", os.path.getsize(out) // 1024, "KB")
