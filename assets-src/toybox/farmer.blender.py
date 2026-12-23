# Господар: the little farmer who strolls about the yard. A toy figure in an embroidered shirt,
# wide blue trousers and a straw bryl, rigged with a simple skeleton and three clips
# (Idle, Walk, Clicked = a wave).
#   Blender --background --factory-startup --python assets-src/toybox/farmer.blender.py
# Blender axes: X right, -Y front, Z up. Exported Y-up, one unit tall, like the animals.
import bpy, math, os
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "models", "farmer.glb")
PREVIEW = os.path.join(ROOT, "assets-src", "toybox", "farmer")

bpy.ops.wm.read_factory_settings(use_empty=True)
MATS = {}
PARTS = []


def lin(c):
    return tuple(((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1,)


def mat(hexc):
    if hexc not in MATS:
        h = hexc.lstrip("#")
        m = bpy.data.materials.new("farmer_" + h)
        m.use_nodes = True
        col = lin(tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = col
        m.diffuse_color = col
        MATS[hexc] = m
    return MATS[hexc]


def keep(o, color, bone):
    o.data.materials.append(mat(color))
    for p in o.data.polygons:
        p.use_smooth = True
    PARTS.append((o, bone))
    return o


def ball(at, r, color, bone, seg=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2 + 2, location=at)
    o = bpy.context.object
    o.scale = (r, r, r) if isinstance(r, (int, float)) else r
    return keep(o, color, bone)


def rod(a, b, r, color, bone, r2=None, seg=12, caps=True):
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=(b - a).length, location=(a + b) / 2)
    o = bpy.context.object
    o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    keep(o, color, bone)
    if caps:
        ball(a, r, color, bone, 12)
        ball(b, r if r2 is None else r2, color, bone, 12)
    return o


def box(at, size, color, bone, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    o = bpy.context.object
    o.scale = size
    if rot:
        o.rotation_euler = rot
    return keep(o, color, bone)


def torus(at, R, r, color, bone, rot=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=20, minor_segments=8, location=at)
    o = bpy.context.object
    if rot:
        o.rotation_euler = rot
    return keep(o, color, bone)


SKIN, SHIRT, RED, BLUE, BOOT, STRAW, STRAW_D, BLACK, HAIR = "#f3c9a0", "#fbf7ee", "#c62828", "#2f6fd0", "#7a3b1f", "#e9c468", "#d4a843", "#2a2320", "#6b4226"

# ---- legs: wide шаровари tucked into boots
for sx, tag in ((1, "L"), (-1, "R")):
    rod((sx * 0.13, 0, 0.56), (sx * 0.14, 0, 0.22), 0.15, BLUE, "leg." + tag, r2=0.16)
    rod((sx * 0.14, 0, 0.24), (sx * 0.14, 0, 0.08), 0.1, BOOT, "leg." + tag, caps=False)
    ball((sx * 0.14, -0.06, 0.07), (0.11, 0.17, 0.08), BOOT, "leg." + tag, 12)
# ---- body: the embroidered shirt and a red sash
rod((0, 0, 0.62), (0, 0, 0.96), 0.24, SHIRT, "body", r2=0.2)
rod((0, 0, 0.58), (0, 0, 0.66), 0.25, RED, "body", caps=False)
box((0.2, -0.12, 0.46), (0.09, 0.05, 0.26), RED, "body")
box((0, -0.215, 0.86), (0.1, 0.03, 0.3), RED, "body")
for z in (0.76, 0.86, 0.96):
    box((0, -0.235, z), (0.045, 0.02, 0.045), BLACK, "body")
torus((0, 0, 1.06), 0.13, 0.035, RED, "body")
# ---- arms: full sleeves gathered at a red cuff
for sx, tag in ((1, "L"), (-1, "R")):
    rod((sx * 0.27, 0, 1.0), (sx * 0.34, 0, 0.66), 0.085, SHIRT, "arm." + tag, r2=0.1)
    rod((sx * 0.335, 0, 0.68), (sx * 0.345, 0, 0.62), 0.085, RED, "arm." + tag, caps=False)
    ball((sx * 0.35, 0, 0.56), 0.075, SKIN, "arm." + tag, 12)
# ---- head
ball((0, 0, 1.3), 0.25, SKIN, "head", 20)
for sx in (-1, 1):
    ball((sx * 0.095, -0.215, 1.33), (0.04, 0.03, 0.055), BLACK, "head", 10)
    ball((sx * 0.085, -0.24, 1.35), 0.014, "#ffffff", "head", 6)
    ball((sx * 0.16, -0.19, 1.25), (0.05, 0.02, 0.035), "#f29a8a", "head", 8)
    ball((sx * 0.235, 0, 1.3), (0.04, 0.05, 0.06), SKIN, "head", 8)
    # a cossack's moustache
    ball((sx * 0.07, -0.24, 1.22), (0.075, 0.025, 0.03), HAIR, "head", 10)
ball((0, -0.245, 1.27), (0.035, 0.03, 0.03), "#e8b089", "head", 8)
for x in (-0.03, 0, 0.03):
    box((x, -0.243 + abs(x) * 0.2, 1.165 + x * x * 12), (0.028, 0.015, 0.014), "#b5523f", "head")
ball((0, 0.03, 1.36), (0.245, 0.24, 0.2), HAIR, "head", 16)
# бриль: pushed to the back of the head with a modest brim, so the face shows from the game's high camera
rod((0, 0.07, 1.46), (0, 0.07, 1.49), 0.35, STRAW, "head", r2=0.32, seg=20, caps=False)
rod((0, 0.07, 1.48), (0, 0.07, 1.64), 0.21, STRAW, "head", r2=0.17, seg=16, caps=False)
ball((0, 0.07, 1.64), (0.17, 0.17, 0.05), STRAW, "head", 12)
torus((0, 0.07, 1.51), 0.205, 0.022, RED, "head")
torus((0, 0.07, 1.475), 0.335, 0.018, STRAW_D, "head")

# ---- skeleton
bpy.ops.object.armature_add(location=(0, 0, 0))
arm = bpy.context.object
arm.name = "farmer_rig"
bpy.ops.object.mode_set(mode="EDIT")
eb = arm.data.edit_bones
for b in list(eb):
    eb.remove(b)


def bone(n, head, tail, parent=None):
    b = eb.new(n); b.head = head; b.tail = tail
    if parent:
        b.parent = eb[parent]


bone("root", (0, 0, 0), (0, 0, 0.3))
bone("body", (0, 0, 0.56), (0, 0, 1.0), "root")
bone("head", (0, 0, 1.06), (0, 0, 1.5), "body")
for sx, tag in ((1, "L"), (-1, "R")):
    bone("arm." + tag, (sx * 0.27, 0, 1.0), (sx * 0.34, 0, 0.6), "body")
    bone("leg." + tag, (sx * 0.13, 0, 0.56), (sx * 0.14, 0, 0.06), "root")
bpy.ops.object.mode_set(mode="OBJECT")

for o, b in PARTS:
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    g = o.vertex_groups.new(name=b); g.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
bpy.ops.object.select_all(action="DESELECT")
for o, _ in PARTS:
    o.select_set(True)
body = PARTS[0][0]
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
body.name = "farmer"
mod = body.modifiers.new("Armature", "ARMATURE"); mod.object = arm
body.parent = arm

# ---- animation
bpy.context.view_layer.objects.active = arm
for pb in arm.pose.bones:
    pb.rotation_mode = "QUATERNION"


def rot(name, turns):
    """Rotations about the armature's own axes (X = swing forward and back, Y = out to the side, Z = turn)."""
    pb = arm.pose.bones[name]
    rest = pb.bone.matrix_local.to_3x3()
    total = Matrix.Identity(3)
    for axis, angle in turns:
        total = Matrix.Rotation(angle, 3, axis) @ total
    pb.rotation_quaternion = (rest.inverted() @ total @ rest).to_quaternion()


def reset():
    for pb in arm.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)


def key(frame):
    for pb in arm.pose.bones:
        pb.keyframe_insert("rotation_quaternion", frame=frame)
        pb.keyframe_insert("location", frame=frame)
        pb.keyframe_insert("scale", frame=frame)


def lift(z):  # the body bone is upright, so its local Y is up
    arm.pose.bones["body"].location = (0, z, 0)


ad = arm.animation_data_create()
made = {}


def clip(name, frames, pose):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    ad.action = act
    for f in range(frames + 1):
        reset(); pose(f / frames * 2 * math.pi, f / frames); key(f + 1)
    made[name] = act


def idle(p, u):
    lift(math.sin(p) * 0.008)
    rot("head", [("Z", math.sin(p) * 0.22), ("Y", math.sin(p * 2) * 0.04)])
    rot("arm.L", [("X", math.sin(p) * 0.06), ("Y", -0.06)])
    rot("arm.R", [("X", -math.sin(p) * 0.06), ("Y", 0.06)])
    rot("body", [("Z", math.sin(p) * 0.04)])


def walk(p, u):
    lift(abs(math.sin(p)) * 0.035)
    rot("body", [("Z", math.sin(p) * 0.09), ("X", 0.04)])
    rot("leg.L", [("X", math.sin(p) * 0.62)])
    rot("leg.R", [("X", -math.sin(p) * 0.62)])
    rot("arm.L", [("X", -math.sin(p) * 0.55), ("Y", -0.08)])
    rot("arm.R", [("X", math.sin(p) * 0.55), ("Y", 0.08)])
    rot("head", [("Z", -math.sin(p) * 0.06), ("X", -math.sin(p * 2) * 0.04)])


def wave(p, u):
    up = math.sin(min(1.0, u * 4) * math.pi / 2) * math.sin(min(1.0, (1 - u) * 4) * math.pi / 2)   # raise, hold, lower
    lift(up * 0.02)
    rot("arm.R", [("Y", up * (2.5 + math.sin(p * 4) * 0.3))])
    rot("arm.L", [("Y", -0.06)])
    rot("head", [("Y", -up * 0.14), ("Z", -up * 0.1)])
    rot("body", [("Y", -up * 0.05)])


clip("Idle", 60, idle)
clip("Walk", 24, walk)
clip("Clicked", 36, wave)
ad.action = None
for name, act in made.items():
    tr = ad.nla_tracks.new(); tr.name = name
    tr.strips.new(name, 1, act)

# ---- one unit tall, standing on the origin; then out
zs = [(body.matrix_world @ v.co).z for v in body.data.vertices]
k = 1.0 / (max(zs) - min(zs))
arm.scale = (k, k, k); arm.location = (0, 0, -min(zs) * k)
bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True); body.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=OUT, use_selection=True, export_animations=True, export_animation_mode="NLA_TRACKS", export_skins=True, export_yup=True)

sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"; sc.render.resolution_x = sc.render.resolution_y = 420; sc.render.film_transparent = True
sc.view_settings.view_transform = "Standard"
sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "MATERIAL"
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"; cam.data.ortho_scale = 1.7
d = Vector((0.7, -1, 0.35)).normalized(); cam.location = Vector((0, 0, 0.5)) + d * 8
cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
for tag, clip_name, frame in (("rest", "Idle", 1), ("walk", "Walk", 7), ("wave", "Clicked", 16)):
    ad.action = bpy.data.actions.get(clip_name)
    sc.frame_set(frame)
    sc.render.filepath = f"{PREVIEW}-{tag}.png"
    bpy.ops.render.render(write_still=True)
ad.action = None
print("FARMER", len(body.data.vertices), "verts", os.path.getsize(OUT) // 1024, "KB")
