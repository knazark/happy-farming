# Renders an icon for every animal and crop from the toybox models, so menus and windows show
# the same creatures and plants as the farm instead of emoji.
#   Blender --background --factory-startup --python assets-src/toybox/icons.blender.py
import bpy, glob, math, os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "public", "icons")
SIZE = 192
ONLY = set(filter(None, os.environ.get("TOYBOX_ONLY", "").split(",")))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.render.resolution_x = sc.render.resolution_y = SIZE
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    sh = sc.display.shading
    sh.light = "STUDIO"
    sh.color_type = "MATERIAL"
    sh.show_shadows = False
    sh.show_cavity = True
    sh.cavity_type = "WORLD"
    sh.cavity_ridge_factor = 0.4
    sh.cavity_valley_factor = 0.6
    sh.show_object_outline = True
    sh.object_outline_color = (0.29, 0.2, 0.15)
    sh.show_specular_highlight = False
    sc.display.render_aa = "16"
    return sc


def viewport_colors():
    # glTF import leaves the viewport colour white: copy each material's base colour into it.
    for m in bpy.data.materials:
        if not m.use_nodes:
            continue
        for n in m.node_tree.nodes:
            if n.type == "BSDF_PRINCIPLED":
                m.diffuse_color = n.inputs["Base Color"].default_value
                m.roughness = 0.9


def bounds(objs):
    lo = Vector((1e9, 1e9, 1e9)); hi = Vector((-1e9, -1e9, -1e9))
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        if o.type != "MESH":
            continue
        ev = o.evaluated_get(dg)
        for v in ev.data.vertices:
            w = ev.matrix_world @ v.co
            lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    return lo, hi


def shoot(path, out, yaw, pitch=0.42, pad=1.08, grow_fruit=0):
    sc = reset()
    bpy.ops.import_scene.gltf(filepath=path)
    viewport_colors()
    objs = []
    for o in sc.objects:
        if o.type != "MESH":
            continue
        # the importer adds an unshaded helper mesh for bone shapes: not part of the model
        if not o.data.materials or o.name.startswith("Icosphere"):
            o.hide_render = True
            continue
        objs.append(o)
    fruit = [o for o in objs if o.name.startswith("fruit")]
    if grow_fruit and fruit:
        # What you harvest is the picture: one fruit (or one bunch), not the whole bush.
        for o in objs:
            if o not in fruit:
                o.hide_render = True
        bpy.ops.object.select_all(action="DESELECT")
        for o in fruit:
            o.select_set(True)
        bpy.context.view_layer.objects.active = fruit[0]
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.separate(type="LOOSE")
        bpy.ops.object.mode_set(mode="OBJECT")
        parts = [o for o in sc.objects if o.type == "MESH" and o.name.startswith("fruit")]
        boxes = {o.name: bounds([o]) for o in parts}
        diag = lambda o: (boxes[o.name][1] - boxes[o.name][0]).length
        centre = lambda o: (boxes[o.name][0] + boxes[o.name][1]) / 2
        biggest = max(diag(o) for o in parts)
        towards = Vector((math.sin(yaw), -math.cos(yaw), 0.6))
        seed = max((o for o in parts if diag(o) > biggest * 0.8), key=lambda o: centre(o).dot(towards))
        keep = [o for o in parts if (centre(o) - centre(seed)).length < diag(seed) * 1.15]
        for o in parts:
            o.hide_render = o not in keep
        objs = keep
    for o in objs:
        for poly in o.data.polygons:
            poly.use_smooth = True
    lo, hi = bounds(objs)
    mid = (lo + hi) / 2
    size = max((hi - lo).length, 0.01)
    cam_data = bpy.data.cameras.new("cam"); cam_data.type = "ORTHO"; cam_data.ortho_scale = size * 0.62 * pad * 1.6
    cam = bpy.data.objects.new("cam", cam_data); sc.collection.objects.link(cam); sc.camera = cam
    d = Vector((math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch)))
    cam.location = mid + d * size * 4
    cam.rotation_euler = (mid - cam.location).to_track_quat("-Z", "Y").to_euler()
    # fit: project the bounds' corners and scale to the larger extent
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


os.makedirs(OUT, exist_ok=True)
done = []
for path in sorted(glob.glob(os.path.join(ROOT, "public", "models", "toy-*.glb"))):
    name = os.path.basename(path)[4:-4]
    if ONLY and name not in ONLY:
        continue
    # models face -Y in Blender after import (+Z forward in glTF): look from the front-left
    shoot(path, os.path.join(OUT, f"animal-{name}.png"), yaw=0.62, pitch=0.30)
    done.append(name)
for path in sorted(glob.glob(os.path.join(ROOT, "public", "models", "plants", "*.glb"))):
    name = os.path.basename(path)[:-4]
    if ONLY and name not in ONLY:
        continue
    shoot(path, os.path.join(OUT, f"crop-{name}.png"), yaw=0.5, pitch=0.5, grow_fruit=1.5)
    done.append(name)
print("ICONS", len(done), " ".join(done))
