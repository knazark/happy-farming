# The farm's own animal library: plush, storybook animals built, rigged and animated by script.
#
# Run inside Blender (any way that executes Python there). Writes one GLB per animal to
# public/models/toy-<id>.glb with the clips Idle, Walk, Run, Eat, Sit and Clicked, and a preview
# picture per animal next to this file.
#
# Every animal is the same recipe: a soft body and an oversized head blended into one skin,
# stubby legs, and features (ears, horns, beak, tail...) that each hang off one bone.
# Forward is -Y, up is +Z; the exporter turns that into glTF's +Z forward.

import bpy, math, os
from mathutils import Vector, Matrix

ROOT = "/Users/knazark/work/happyFarming"
OUT = ROOT + "/public/models/"
PREVIEW = ROOT + "/assets-src/toybox/"

WHITE = (0.98, 0.96, 0.92)
BLACK = (0.10, 0.09, 0.10)
PINK = (1.0, 0.68, 0.76)
DARK_PINK = (0.90, 0.48, 0.56)
EYE = (0.04, 0.04, 0.05)
BLUSH = (1.0, 0.50, 0.58)
ORANGE = (1.0, 0.62, 0.15)
RED = (0.90, 0.20, 0.18)
CREAM = (0.96, 0.90, 0.74)
HOOF = (0.28, 0.22, 0.20)
DARK = (0.24, 0.22, 0.22)

ANIMALS = {
    "cow": dict(
        kind="quad", body=(0.42, 0.58, 0.40), body_z=0.66, head=0.40, head_at=(0, -0.60, 1.02),
        coat=WHITE, leg=0.34, leg_r=0.13, leg_xy=(0.23, 0.33), foot=HOOF,
        snout=dict(at=(0, -0.37, -0.10), r=(0.26, 0.16, 0.19), color=PINK, nostrils=True),
        ears=dict(at=(0.36, 0.08, 0.20), r=(0.17, 0.07, 0.11), color=BLACK, droop=0.35),
        horns=CREAM, tail=dict(kind="tuft", color=BLACK),
        patches=[((0.30, 0.05, 0.86), 0.30), ((-0.32, 0.30, 0.80), 0.28), ((0.10, 0.48, 0.92), 0.22), ((-0.22, -0.56, 1.30), 0.24)],
        patch_color=BLACK, udder=True,
    ),
    "pig": dict(
        kind="quad", body=(0.44, 0.56, 0.40), body_z=0.58, head=0.39, head_at=(0, -0.56, 0.86),
        coat=PINK, leg=0.24, leg_r=0.13, leg_xy=(0.24, 0.32), foot=DARK_PINK,
        snout=dict(at=(0, -0.38, -0.06), r=(0.17, 0.10, 0.14), color=DARK_PINK, nostrils=True),
        ears=dict(at=(0.26, 0.02, 0.30), r=(0.15, 0.06, 0.17), color=DARK_PINK, droop=-0.5),
        tail=dict(kind="curl", color=DARK_PINK),
    ),
    "chicken": dict(
        kind="bird", body=(0.33, 0.38, 0.33), body_z=0.56, head=0.27, head_at=(0, -0.26, 0.98),
        coat=WHITE, leg=0.26, leg_r=0.035, leg_xy=(0.13, 0.0), foot=ORANGE,
        beak=ORANGE, comb=RED, wattle=RED, wing=(0.95, 0.90, 0.80), tail=dict(kind="feathers", color=(0.95, 0.90, 0.80)),
    ),
    "sheep": dict(
        kind="quad", body=(0.42, 0.52, 0.40), body_z=0.62, head=0.30, head_at=(0, -0.56, 0.90),
        coat=WHITE, head_color=DARK, wool=True, leg=0.26, leg_r=0.09, leg_xy=(0.22, 0.30), leg_color=DARK, foot=DARK,
        snout=dict(at=(0, -0.26, -0.08), r=(0.15, 0.12, 0.12), color=DARK),
        ears=dict(at=(0.30, 0.04, 0.06), r=(0.13, 0.05, 0.07), color=DARK, droop=0.5),
        tail=dict(kind="pom", color=WHITE),
    ),
    "goat": dict(
        kind="quad", body=(0.35, 0.50, 0.35), body_z=0.68, head=0.33, head_at=(0, -0.54, 1.02),
        coat=(0.95, 0.92, 0.86), leg=0.38, leg_r=0.09, leg_xy=(0.19, 0.30), foot=HOOF,
        snout=dict(at=(0, -0.31, -0.10), r=(0.17, 0.14, 0.14), color=(0.90, 0.84, 0.76), nostrils=True),
        ears=dict(at=(0.32, 0.06, 0.10), r=(0.16, 0.06, 0.08), color=(0.82, 0.74, 0.64), droop=0.55),
        horns=(0.62, 0.55, 0.48), horn_len=2.2, beard=(0.90, 0.84, 0.76), tail=dict(kind="stub", color=(0.95, 0.92, 0.86)),
        patches=[((0.22, 0.20, 0.90), 0.24), ((-0.20, -0.52, 1.28), 0.20)], patch_color=(0.74, 0.60, 0.46),
    ),
    "rabbit": dict(
        kind="quad", body=(0.33, 0.40, 0.33), body_z=0.44, head=0.33, head_at=(0, -0.38, 0.76),
        coat=(0.74, 0.62, 0.55), leg=0.13, leg_r=0.10, leg_xy=(0.18, 0.24), foot=(0.93, 0.88, 0.84),
        snout=dict(at=(0, -0.29, -0.10), r=(0.14, 0.09, 0.10), color=(0.93, 0.88, 0.84)), nose=PINK,
        ears=dict(at=(0.13, 0.06, 0.50), r=(0.075, 0.05, 0.27), color=(0.74, 0.62, 0.55), droop=0.12),
        tail=dict(kind="pom", color=WHITE),
    ),
    "cat": dict(
        kind="quad", body=(0.29, 0.42, 0.29), body_z=0.50, head=0.37, head_at=(0, -0.42, 0.84),
        coat=(0.96, 0.60, 0.18), leg=0.24, leg_r=0.10, leg_xy=(0.16, 0.27), foot=CREAM,
        snout=dict(at=(0, -0.29, -0.10), r=(0.13, 0.08, 0.09), color=CREAM), nose=PINK,
        ears=dict(kind="cone", color=(0.96, 0.60, 0.18), size=1.5, inner=PINK), tail=dict(kind="long", color=(0.96, 0.60, 0.18), up=True),
        patches=[((0, 0.15, 0.78), 0.16), ((0, 0.40, 0.72), 0.13)], patch_color=(0.80, 0.42, 0.10),
    ),
    "dog": dict(
        kind="quad", body=(0.33, 0.48, 0.32), body_z=0.58, head=0.36, head_at=(0, -0.50, 0.92),
        coat=(0.96, 0.93, 0.88), leg=0.30, leg_r=0.10, leg_xy=(0.19, 0.30), foot=(0.96, 0.93, 0.88),
        snout=dict(at=(0, -0.34, -0.08), r=(0.18, 0.16, 0.14), color=(0.96, 0.93, 0.88)), nose=BLACK,
        ears=dict(at=(0.34, 0.04, 0.02), r=(0.09, 0.09, 0.20), color=(0.55, 0.35, 0.23), droop=0.0),
        tail=dict(kind="long", color=(0.55, 0.35, 0.23), up=True),
        patches=[((0.20, 0.25, 0.86), 0.26), ((0.20, -0.74, 1.04), 0.17)], patch_color=(0.55, 0.35, 0.23),
    ),
    "horse": dict(
        # a sturdy little pony: round barrel, big head, short thick legs, white blaze and socks
        kind="quad", body=(0.40, 0.56, 0.40), body_z=0.80, head=0.38, head_at=(0, -0.58, 1.30), neck=(2, 0.28),
        coat=(0.76, 0.47, 0.25), leg=0.44, leg_r=0.12, leg_xy=(0.22, 0.34), foot=(0.25, 0.17, 0.13), sock=WHITE,
        snout=dict(at=(0, -0.36, -0.14), r=(0.22, 0.22, 0.19), color=(0.96, 0.86, 0.72), nostrils=True),
        ears=dict(kind="cone", color=(0.76, 0.47, 0.25)), mane=(0.33, 0.19, 0.11),
        tail=dict(kind="plume", color=(0.33, 0.19, 0.11)),
        patches=[((0, -0.93, 1.44), 0.15)], patch_color=WHITE,
    ),
    "duck": dict(
        kind="bird", body=(0.32, 0.42, 0.29), body_z=0.42, head=0.26, head_at=(0, -0.30, 0.84),
        coat=WHITE, leg=0.15, leg_r=0.035, leg_xy=(0.13, 0.0), foot=ORANGE,
        beak=ORANGE, beak_kind="bill", wing=(0.90, 0.90, 0.88), tail=dict(kind="stub", color=WHITE),
    ),
    "goose": dict(
        kind="bird", body=(0.33, 0.46, 0.31), body_z=0.54, head=0.22, head_at=(0, -0.42, 1.22), neck=(3, 0.13),
        coat=WHITE, leg=0.24, leg_r=0.04, leg_xy=(0.14, 0.0), foot=ORANGE,
        beak=(1.0, 0.55, 0.05), beak_kind="bill", wing=(0.86, 0.89, 0.93), tail=dict(kind="stub", color=WHITE),
    ),
    "turkey": dict(
        kind="bird", body=(0.40, 0.42, 0.40), body_z=0.62, head=0.21, head_at=(0, -0.40, 1.10), neck=(2, 0.12),
        coat=(0.37, 0.26, 0.22), leg=0.26, leg_r=0.04, leg_xy=(0.15, 0.0), foot=(0.80, 0.66, 0.55),
        beak=(1.0, 0.80, 0.50), wattle=RED, wing=(0.48, 0.34, 0.28), tail=dict(kind="fan", color=(0.56, 0.38, 0.28), tip=CREAM),
    ),
}

# ---------------------------------------------------------------- building blocks

def material(name, color):
    # Colours in this file are written as they should look on screen (sRGB); Blender wants linear.
    color = tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in color)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.diffuse_color = (*color, 1)
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = 0.9
    return m


class Parts:
    """Collects pieces of one animal; each piece remembers the bone it belongs to."""

    def __init__(self, name):
        self.name = name
        self.items = []  # (object, bone or None for the blended skin)
        self.mats = {}

    def mat(self, color):
        key = tuple(round(c, 3) for c in color)
        if key not in self.mats:
            self.mats[key] = material(f"{self.name}_{len(self.mats)}", color)
        return self.mats[key]

    def add(self, obj, color, bone):
        obj.data.materials.append(self.mat(color))
        for p in obj.data.polygons:
            p.use_smooth = True
        self.items.append((obj, bone))
        return obj

    def ball(self, at, r, color, bone, rot=(0, 0, 0)):
        radii = r if isinstance(r, tuple) else (r, r, r)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1, location=at, rotation=rot)
        o = bpy.context.active_object
        o.scale = radii
        return self.add(o, color, bone)

    def cone(self, at, r1, r2, depth, color, bone, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=r1, radius2=r2, depth=depth, location=at, rotation=rot)
        return self.add(bpy.context.active_object, color, bone)

    def capsule(self, top, bottom, r, color, bone):
        """A smooth rounded limb: a cylinder with a ball at each end."""
        top, bottom = Vector(top), Vector(bottom)
        d = top - bottom
        bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=r, depth=d.length, location=(top + bottom) / 2,
                                            rotation=d.to_track_quat("Z", "Y").to_euler())
        self.add(bpy.context.active_object, color, bone)
        self.ball(top, r, color, bone)
        self.ball(bottom, r, color, bone)

    def torus(self, at, major, minor, color, bone, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=20, minor_segments=8, location=at, rotation=rot)
        return self.add(bpy.context.active_object, color, bone)


def smoothstep(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def build(name, spec):
    bpy.ops.wm.read_homefile(use_empty=True, use_factory_startup=True)
    P = Parts(name)
    bird = spec["kind"] == "bird"
    coat = spec["coat"]
    bx, by, bz = spec["body"]
    B = Vector((0, 0, spec["body_z"]))
    H = Vector(spec["head_at"])
    hr = spec["head"]
    leg = spec["leg"]

    # ---- the blended skin: body and head (and what grows out of them) fused into one soft shape
    skin = [P.ball(B, (bx, by, bz), coat, None), P.ball(H, hr, coat, None)]
    # a little neck so the two do not pinch where they meet
    neck_n, neck_r = spec.get("neck", (1, hr * 0.72))
    for i in range(neck_n):
        skin.append(P.ball(B.lerp(H, 0.55 if neck_n == 1 else (i + 1) / (neck_n + 1)), neck_r, coat, None))
    if spec.get("wool"):
        # curls: a coat of little balls over the body, and a tuft on the head
        for ring, (lift, n) in enumerate(((0.75, 5), (0.25, 8), (-0.2, 8))):
            for i in range(n):
                a = (i + ring * 0.5) / n * 2 * math.pi
                w = math.sqrt(1 - lift * lift)
                skin.append(P.ball(B + Vector((bx * w * math.cos(a), by * w * math.sin(a), bz * lift)), 0.17, coat, None))
        skin.append(P.ball(B + Vector((0, 0, bz)), 0.2, coat, None))
        skin.append(P.ball(H + Vector((0, hr * 0.25, hr * 0.78)), hr * 0.5, coat, None))
    if spec.get("udder"):
        skin.append(P.ball(B + Vector((0, by * 0.35, -bz * 0.9)), (0.16, 0.18, 0.12), coat, None))
    if "snout" in spec:
        s = spec["snout"]
        skin.append(P.ball(H + Vector(s["at"]), s["r"], coat, None))
    bpy.ops.object.select_all(action="DESELECT")
    for o in skin:
        o.select_set(True)
    bpy.context.view_layer.objects.active = skin[0]
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.join()
    body = bpy.context.active_object
    body.name = name
    m = body.modifiers.new("remesh", "REMESH"); m.mode = "VOXEL"; m.voxel_size = 0.03
    bpy.ops.object.modifier_apply(modifier="remesh")
    m = body.modifiers.new("smooth", "SMOOTH"); m.factor = 0.6; m.iterations = 8
    bpy.ops.object.modifier_apply(modifier="smooth")
    m = body.modifiers.new("dec", "DECIMATE"); m.ratio = min(1.0, 3200 / max(1, len(body.data.polygons)))
    bpy.ops.object.modifier_apply(modifier="dec")
    for p in body.data.polygons:
        p.use_smooth = True
    P.items = [(body, None)]  # the joined pieces are gone; only the fused skin remains

    # colour the skin by where each face is
    slots = {}
    def slot(color):
        key = tuple(round(c, 3) for c in color)
        if key not in slots:
            body.data.materials.append(P.mat(color))
            slots[key] = len(body.data.materials) - 1
        return slots[key]
    body.data.materials.clear()
    base = slot(coat)
    for poly in body.data.polygons:
        c = poly.center
        idx = base
        if "snout" in spec:
            s = spec["snout"]; S = H + Vector(s["at"])
            d = Vector(((c.x - S.x) / (s["r"][0] * 1.05), (c.y - S.y) / (s["r"][1] * 1.25), (c.z - S.z) / (s["r"][2] * 1.05)))
            if d.length < 1 and c.y < S.y + s["r"][1] * 0.2:
                idx = slot(s["color"])
        if "head_color" in spec and (c - H).length < hr * 1.12 and c.y < H.y + hr * 0.45 and c.z < H.z + hr * 0.6:
            idx = slot(spec["head_color"])
        if spec.get("udder") and c.z < B.z - bz * 0.86 and c.y > by * 0.05:
            idx = slot(PINK)
        for centre, radius in spec.get("patches", []):
            if (c - Vector(centre)).length < radius and idx == base:
                idx = slot(spec["patch_color"])
        poly.material_index = idx

    # ---- features, each riding one bone
    hx = hr * 0.46
    # Big glossy eyes set low and wide, rosy cheeks, a little smile: the face does most of the charm.
    hx = hr * 0.5
    eye_y, eye_z = H.y - hr * 0.76, H.z + hr * 0.08
    for sx in (1, -1):
        P.ball((sx * hx, eye_y, eye_z), (hr * 0.2, hr * 0.17, hr * 0.23), EYE, "eyes")
        P.ball((sx * hx + hr * 0.07, eye_y - hr * 0.15, eye_z + hr * 0.1), hr * 0.075, (1, 1, 1), "eyes")
        P.ball((sx * hx - hr * 0.06, eye_y - hr * 0.15, eye_z - hr * 0.08), hr * 0.035, (1, 1, 1), "eyes")
        P.ball((sx * hr * 0.74, H.y - hr * 0.5, H.z - hr * 0.26), (hr * 0.17, hr * 0.07, hr * 0.12), BLUSH, "head")
    if "snout" in spec:
        s = spec["snout"]; S = H + Vector(s["at"])
        P.ball((0, S.y - s["r"][1] * 0.72, S.z - s["r"][2] * 0.62), (s["r"][0] * 0.42, s["r"][1] * 0.3, s["r"][2] * 0.16), (0.55, 0.22, 0.26), "head")
    if "snout" in spec and spec["snout"].get("nostrils"):
        s = spec["snout"]; S = H + Vector(s["at"])
        for sx in (1, -1):
            P.ball((sx * s["r"][0] * 0.4, S.y - s["r"][1] * 0.95, S.z + s["r"][2] * 0.1), s["r"][0] * 0.13, (0.55, 0.28, 0.33), "head")
    if "nose" in spec:
        s = spec["snout"]; S = H + Vector(s["at"])
        P.ball((0, S.y - s["r"][1] * 0.9, S.z + s["r"][2] * 0.35), (hr * 0.10, hr * 0.07, hr * 0.07), spec["nose"], "head")
    if "beard" in spec:
        P.cone(H + Vector((0, -hr * 0.62, -hr * 0.95)), hr * 0.16, 0.01, hr * 0.5, spec["beard"], "head", rot=(math.pi - 0.25, 0, 0))
    if "mane" in spec:
        top = H + Vector((0, hr * 0.35, hr * 0.9))
        base = B + Vector((0, -by * 0.3, bz * 0.98))
        for i in range(5):
            at = top.lerp(base, i / 4)
            P.ball(at + Vector(((i % 2 - 0.5) * 0.06, 0, 0)), (0.13, 0.16, 0.17), spec["mane"], "head" if i < 2 else "body")
        # the forelock, flopping over the brow
        P.ball(H + Vector((0.04, -hr * 0.45, hr * 0.88)), (0.14, 0.17, 0.12), spec["mane"], "head")
        P.ball(H + Vector((-0.05, -hr * 0.1, hr * 0.98)), (0.15, 0.17, 0.12), spec["mane"], "head")
    if "ears" in spec and spec["ears"].get("kind") == "cone":
        for sx, tag in ((1, "L"), (-1, "R")):
            k = spec["ears"].get("size", 1.0)
            P.cone(H + Vector((sx * hr * 0.55, hr * 0.05, hr * (0.92 + (k - 1) * 0.22))), hr * 0.30 * k, 0.02, hr * 0.62 * k, spec["ears"]["color"], "ear." + tag, rot=(0, sx * 0.3, 0))
            if "inner" in spec["ears"]:
                P.cone(H + Vector((sx * hr * 0.55, -hr * 0.06 * k, hr * (0.90 + (k - 1) * 0.22))), hr * 0.18 * k, 0.01, hr * 0.44 * k, spec["ears"]["inner"], "ear." + tag, rot=(0, sx * 0.3, 0))
    elif "ears" in spec:
        e = spec["ears"]
        for sx, tag in ((1, "L"), (-1, "R")):
            P.ball(H + Vector((sx * e["at"][0], e["at"][1], e["at"][2])), e["r"], e["color"], "ear." + tag, rot=(0, sx * e["droop"], sx * 0.2))
    if "horns" in spec:
        for sx in (1, -1):
            hl = spec.get("horn_len", 1.0)
            P.cone(H + Vector((sx * hr * 0.42, 0.02 + (hl - 1) * hr * 0.12, hr * (0.92 + (hl - 1) * 0.12))), hr * 0.12, hr * 0.03, hr * 0.42 * hl, spec["horns"], "head", rot=(0.15 + (hl - 1) * 0.35, sx * 0.45, 0))
    if spec.get("beak_kind") == "bill":
        P.ball(H + Vector((0, -hr * 1.05, -hr * 0.12)), (hr * 0.42, hr * 0.48, hr * 0.17), spec["beak"], "head")
    elif "beak" in spec:
        P.cone(H + Vector((0, -hr * 1.05, -hr * 0.08)), hr * 0.26, 0.01, hr * 0.5, spec["beak"], "head", rot=(math.pi / 2, 0, 0))
    if "comb" in spec:
        for i, (dy, r) in enumerate(((-0.38, 0.26), (0.0, 0.34), (0.38, 0.26))):
            P.ball(H + Vector((0, dy * hr, hr * 0.95)), (hr * 0.14, hr * r, hr * r), spec["comb"], "head")
    if "wattle" in spec:
        P.ball(H + Vector((0, -hr * 0.78, -hr * 0.62)), (hr * 0.13, hr * 0.12, hr * 0.22), spec["wattle"], "head")
    if "wing" in spec:
        for sx, tag in ((1, "L"), (-1, "R")):
            P.ball(B + Vector((sx * bx * 0.92, by * 0.08, bz * 0.05)), (bx * 0.26, by * 0.62, bz * 0.58), spec["wing"], "wing." + tag)

    # legs
    lx, ly = spec["leg_xy"]
    hips = {}
    if bird:
        for sx, tag in ((1, "L"), (-1, "R")):
            hips["leg." + tag] = Vector((sx * lx, ly, leg + 0.06))
            P.capsule(hips["leg." + tag], (sx * lx, ly, 0.05), spec["leg_r"], spec["foot"], "leg." + tag)
            P.ball((sx * lx, ly - 0.07, 0.03), (0.09, 0.13, 0.035), spec["foot"], "leg." + tag)
    else:
        for sx, sy, tag in ((1, -1, "FL"), (-1, -1, "FR"), (1, 1, "BL"), (-1, 1, "BR")):
            hips["leg." + tag] = Vector((sx * lx, sy * ly, leg + 0.08))
            P.capsule(hips["leg." + tag], (sx * lx, sy * ly, spec["leg_r"] * 0.9), spec["leg_r"], spec.get("leg_color", coat), "leg." + tag)
            if "sock" in spec:
                P.capsule((sx * lx, sy * ly, leg * 0.42), (sx * lx, sy * ly, spec["leg_r"] * 0.9), spec["leg_r"] * 1.06, spec["sock"], "leg." + tag)
            P.ball((sx * lx, sy * ly, spec["leg_r"] * 0.55), (spec["leg_r"] * 1.14, spec["leg_r"] * 1.14, spec["leg_r"] * 0.6), spec["foot"], "leg." + tag)

    # tail
    T = B + Vector((0, by * 0.96, bz * 0.25))
    t = spec.get("tail")
    if t:
        if t["kind"] == "tuft":
            P.capsule(T, T + Vector((0, 0.10, -0.34)), 0.035, coat, "tail")
            P.ball(T + Vector((0, 0.11, -0.42)), (0.07, 0.07, 0.10), t["color"], "tail")
        elif t["kind"] == "curl":
            P.torus(T + Vector((0, 0.07, 0.05)), 0.09, 0.03, t["color"], "tail", rot=(0, math.pi / 2, 0))
        elif t["kind"] == "pom":
            P.ball(T + Vector((0, 0.04, 0.02)), 0.12, t["color"], "tail")
        elif t["kind"] == "stub":
            P.ball(T + Vector((0, 0.05, 0.10)), (0.07, 0.10, 0.13), t["color"], "tail", rot=(-0.6, 0, 0))
        elif t["kind"] == "long":
            tip = T + (Vector((0, 0.16, 0.36)) if t["up"] else Vector((0, 0.14, -0.50)))
            P.capsule(T, tip, 0.055 if t["up"] else 0.085, t["color"], "tail")
        elif t["kind"] == "plume":
            # a full, soft tail that swells towards the end
            for k, (dy, dz, rad) in enumerate(((0.06, -0.02, 0.09), (0.13, -0.16, 0.12), (0.17, -0.34, 0.14), (0.16, -0.52, 0.11))):
                P.ball(T + Vector((0, dy, dz)), (rad, rad, rad * 1.25), t["color"], "tail")
        elif t["kind"] == "fan":
            for i in range(7):
                a = (i - 3) * 0.36
                at = T + Vector((math.sin(a) * 0.34, 0.02, 0.10 + math.cos(a) * 0.34))
                P.ball(at, (0.10, 0.04, 0.24), t["color"], "tail", rot=(0, a, 0))
                P.ball(T + Vector((math.sin(a) * 0.50, 0.03, 0.10 + math.cos(a) * 0.50)), (0.09, 0.035, 0.07), t["tip"], "tail", rot=(0, a, 0))
        elif t["kind"] == "feathers":
            for dx, dz, r in ((0, 0.20, 0.16), (0.09, 0.10, 0.13), (-0.09, 0.10, 0.13)):
                P.ball(T + Vector((dx, 0.04, dz)), (r * 0.5, r * 0.7, r), t["color"], "tail", rot=(-0.5, 0, 0))

    # ---- skeleton
    bpy.ops.object.select_all(action="DESELECT")
    arm_data = bpy.data.armatures.new(name + "_rig")
    arm = bpy.data.objects.new(name + "_rig", arm_data)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    def bone(n, head, tail, parent=None):
        b = arm_data.edit_bones.new(n); b.head = Vector(head); b.tail = Vector(tail); b.roll = 0
        if parent:
            b.parent = arm_data.edit_bones[parent]
        return b
    bone("root", (0, 0, 0), (0, 0, 0.2))
    # the body bone stands upright at the body's centre, so "along the bone" is simply "up"
    bone("body", (0, 0, leg), (0, 0, leg + 0.3), "root")
    neck = B.lerp(H, 0.5)
    bone("head", neck, neck + Vector((0, 0, 0.3)), "body")
    # the eyes have a bone of their own, upright at eye height, so they can blink (squash along it)
    bone("eyes", (0, eye_y, eye_z), (0, eye_y, eye_z + 0.1), "head")
    if "ears" in spec:
        e = spec["ears"]
        cone = e.get("kind") == "cone"
        for sx, tag in ((1, "L"), (-1, "R")):
            base_at = H + (Vector((sx * hr * 0.5, 0, hr * 0.7)) if cone else Vector((sx * e["at"][0] * 0.7, e["at"][1], e["at"][2] * 0.8)))
            bone("ear." + tag, base_at, base_at + Vector((sx * 0.2, 0, 0.05)), "head")
    if "wing" in spec:
        for sx, tag in ((1, "L"), (-1, "R")):
            at = B + Vector((sx * bx * 0.8, -by * 0.2, bz * 0.45))
            bone("wing." + tag, at, at + Vector((sx * 0.05, 0.25, -0.1)), "body")
    for n, hip in hips.items():
        bone(n, hip, (hip.x, hip.y, 0.02), "body")
    if t:
        bone("tail", T, T + Vector((0, 0.2, 0.0)), "body")
    bpy.ops.object.mode_set(mode="OBJECT")

    # ---- skin weights: features are rigid on their bone; the skin blends body into head
    for o, b in P.items:
        if b is None:
            gb = o.vertex_groups.new(name="body"); gh = o.vertex_groups.new(name="head")
            axis = H - B
            for v in o.data.vertices:
                along = (v.co - B).dot(axis) / axis.length_squared
                w = smoothstep(0.35, 0.65, along)
                gb.add([v.index], 1 - w, "REPLACE"); gh.add([v.index], w, "REPLACE")
        else:
            bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
            g = o.vertex_groups.new(name=b); g.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    bpy.ops.object.select_all(action="DESELECT")
    for o, _ in P.items:
        o.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    mod = body.modifiers.new("Armature", "ARMATURE"); mod.object = arm
    body.parent = arm

    animate(arm, bird, "ears" in spec, "wing" in spec, bool(t))
    return arm, body


# ---------------------------------------------------------------- animation

def animate(arm, bird, has_ears, has_wings, has_tail):
    bpy.context.view_layer.objects.active = arm
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
    legs = [b.name for b in arm.pose.bones if b.name.startswith("leg.")]

    def rot(name, turns):
        """Rotations about the armature's own axes (X = sideways hinge, Y = roll, Z = yaw)."""
        pb = arm.pose.bones.get(name)
        if not pb:
            return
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

    def squash(up):  # volume-preserving squash and stretch of the whole toy
        side = 1 / math.sqrt(up)
        arm.pose.bones["body"].scale = (side, up, side)

    def swing(phase, reach, lift=0.16):
        """Legs step in diagonal pairs; each one is picked up as it comes forward, not dragged."""
        for n in legs:
            if bird:
                off = 0 if n.endswith("L") else math.pi
            else:
                off = 0 if n in ("leg.FL", "leg.BR") else math.pi
            rot(n, [("X", math.sin(phase + off) * reach)])
            arm.pose.bones[n].scale = (1, 1 - lift * max(0.0, -math.cos(phase + off)), 1)

    def blink(u, *moments):
        """Eyes shut for a moment at each of the given points of the clip (0..1)."""
        pb = arm.pose.bones.get("eyes")
        if pb and any(m <= u < m + 0.045 for m in moments):
            pb.scale = (1, 0.1, 1)

    def ears(angle):
        rot("ear.L", [("Y", angle)]); rot("ear.R", [("Y", -angle)])

    def wings(angle):
        rot("wing.L", [("Y", -angle)]); rot("wing.R", [("Y", angle)])

    ad = arm.animation_data or arm.animation_data_create()
    made = {}

    def clip(name, frames, pose):
        act = bpy.data.actions.new(name); act.use_fake_user = True
        ad.action = act
        for f in range(frames + 1):
            reset(); pose(f / frames * 2 * math.pi, f / frames); key(f + 1)
        made[name] = act

    def idle(p, u):
        squash(1 + math.sin(p) * 0.025)
        rot("head", [("Z", math.sin(p) * 0.16), ("Y", math.sin(p * 2) * 0.05)])
        flick = math.sin(p * 6) * 0.35 if 0.55 < u < 0.72 else 0
        ears(math.sin(p) * 0.06 + flick)
        rot("tail", [("Z", math.sin(p * 3) * 0.45)])
        wings(max(0, math.sin(p * 2 - 1)) * 0.12)
        blink(u, 0.30, 0.74, 0.80)

    def walk(p, u):
        lift(abs(math.sin(p)) * 0.05)
        squash(1 + math.cos(p * 2) * 0.03)
        rot("body", [("Y", math.sin(p) * (0.13 if bird else 0.07)), ("X", math.sin(p * 2) * 0.03)])
        swing(p, 0.62)
        # head, ears and tail trail a beat behind the body: that lag is what makes it feel soft
        rot("head", [("X", -math.sin(p * 2 - 0.7) * (0.12 if bird else 0.07)), ("Y", -math.sin(p - 0.5) * 0.06)])
        ears(math.sin(p * 2 - 1.3) * 0.22)
        rot("tail", [("Z", math.sin(p - 0.9) * 0.5), ("X", math.sin(p * 2 - 1.2) * 0.12)])

    def run(p, u):
        lift(abs(math.sin(p)) * 0.13)
        squash(1 + math.cos(p * 2) * 0.07)
        rot("body", [("X", 0.10 + math.sin(p * 2) * 0.07), ("Y", math.sin(p) * 0.09)])
        swing(p, 0.95, 0.26)
        rot("head", [("X", -0.10 - math.sin(p * 2) * 0.07)])
        ears(-0.3 + math.sin(p * 2) * 0.2)
        rot("tail", [("Z", math.sin(p * 2) * 0.5), ("X", -0.4)])
        wings(0.5 + math.sin(p * 2) * 0.5)

    def eat(p, u):
        nod = math.sin(p * 4) * 0.10
        rot("body", [("X", 0.10)])
        rot("head", [("X", (0.85 if bird else 0.55) + nod)])
        squash(1 - 0.02 + math.sin(p * 4) * 0.015)
        ears(0.12)
        rot("tail", [("Z", math.sin(p * 2) * 0.35)])

    def sit(p, u):
        lift(-0.07 + math.sin(p) * 0.008)
        rot("body", [("X", -0.32)])
        rot("head", [("X", 0.30), ("Z", math.sin(p) * 0.12)])
        for n in legs:
            rot(n, [("X", 0.32 if (bird or n[4] == "F") else -0.85)])
        ears(math.sin(p) * 0.05)
        blink(u, 0.42)
        rot("tail", [("Z", math.sin(p * 2) * 0.3)])

    def clicked(p, u):
        # anticipation, a happy hop, a soft landing
        if u < 0.2:
            k = u / 0.2; squash(1 - 0.22 * k); lift(-0.06 * k)
        elif u < 0.7:
            k = (u - 0.2) / 0.5; arc = math.sin(k * math.pi)
            squash(1 + 0.16 * arc); lift(0.34 * arc)
            ears(-0.5 * arc); wings(1.1 * arc); swing(k * math.pi * 2, 0.4)
        else:
            k = (u - 0.7) / 0.3; squash(1 - 0.16 * math.sin(k * math.pi)); lift(0)
        rot("head", [("X", -0.2 * math.sin(u * math.pi))])
        rot("tail", [("Z", math.sin(p * 3) * 0.6)])

    clip("Idle", 72, idle)
    clip("Walk", 20, walk)
    clip("Run", 12, run)
    clip("Eat", 48, eat)
    clip("Sit", 48, sit)
    clip("Clicked", 20, clicked)

    ad.action = None
    for tr in list(ad.nla_tracks):
        ad.nla_tracks.remove(tr)
    for name, act in made.items():
        tr = ad.nla_tracks.new(); tr.name = name
        tr.strips.new(name, 1, act).name = name
    reset()
    return made


# ---------------------------------------------------------------- output

def export(name, arm, body, preview_clip="Walk", preview_frame=6):
    # one unit tall, standing on the origin
    zs = [(body.matrix_world @ v.co).z for v in body.data.vertices]
    k = 1.0 / (max(zs) - min(zs))
    arm.scale = (k, k, k); arm.location = (0, 0, -min(zs) * k)
    bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True); body.select_set(True)
    bpy.context.view_layer.objects.active = arm
    path = OUT + "toy-" + name + ".glb"
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_animations=True,
                              export_animation_mode="NLA_TRACKS", export_skins=True, export_yup=True)
    # previews: at rest, and mid-stride
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"; sc.render.resolution_x = sc.render.resolution_y = 420; sc.render.film_transparent = True
    sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "MATERIAL"
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.data.ortho_scale = 1.9
    d = Vector((0.8, -1, 0.45)).normalized(); cam.location = Vector((0, -0.1, 0.5)) + d * 8
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    shots = []
    views = [("rest", None, 1), ("walk", preview_clip, preview_frame), ("eat", "Eat", 10), ("sit", "Sit", 10)]
    if os.environ.get("TOYBOX_STRIP"):
        # a strip of the walk seen from the side, and a blink, for checking the motion
        d = Vector((1, -0.35, 0.18)).normalized(); cam.location = Vector((0, -0.1, 0.5)) + d * 8
        cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        views = [(f"w{f:02d}", "Walk", f) for f in (1, 4, 7, 10, 13, 16, 19)] + [("blink", "Idle", 23)]
    for tag, clip_name, frame in views:
        arm.animation_data.action = bpy.data.actions.get(clip_name) if clip_name else None
        if not clip_name:
            for pb in arm.pose.bones:
                pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
        sc.frame_set(frame)
        sc.render.filepath = f"{PREVIEW}{name}-{tag}.png"
        bpy.ops.render.render(write_still=True)
        shots.append(sc.render.filepath)
    arm.animation_data.action = None
    return {"file": path, "bytes": os.path.getsize(path), "faces": len(body.data.polygons), "shots": shots}


def main(names=None):
    report = {}
    only = os.environ.get("TOYBOX_ONLY")
    for name in (names or (only.split(",") if only else list(ANIMALS))):
        arm, body = build(name, ANIMALS[name])
        report[name] = export(name, arm, body)
    return report


result = main()
