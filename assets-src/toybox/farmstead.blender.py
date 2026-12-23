# The rest of the farmstead as baked models, like the khata: the sweep well, the windmill,
# the small thatched sheds, the doghouse.
#   Blender --background --factory-startup --python assets-src/toybox/farmstead.blender.py
# TOYBOX_ONLY=well,windmill limits what is rebuilt. Blender axes: X right, -Y front, Z up.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakekit import *  # noqa: F401,F403
from mathutils import Vector

ONLY = set(filter(None, os.environ.get("TOYBOX_ONLY", "").split(",")))


def well():
    start()
    rod((0, 0, 0), (0, 0, 0.72), 0.74, STONE, r2=0.66, seg=20, rings=5, bevel=0.05)
    # stonework: two offset courses of rounded blocks
    for row, (z, n, r) in enumerate(((0.2, 11, 0.74), (0.5, 10, 0.7))):
        for i in range(n):
            a = (i + row * 0.5) / n * math.tau
            box((math.cos(a) * r, math.sin(a) * r, z), (0.3, 0.16, 0.2), STONE_D if (i + row) % 2 else STONE, 0.05, 1, rot=(0, 0, a + math.pi / 2))
    torus((0, 0, 0.76), 0.62, 0.1, WOOD)
    rod((0, 0, 0.66), (0, 0, 0.7), 0.54, WATER, seg=20)
    # журавель: a forked post, the long sweep with its counterweight, a rope and a bucket
    rod((-1.05, 0, 0), (-1.05, 0, 2.55), 0.12, DARK, r2=0.08, rings=6)
    for sy in (-1, 1):
        rod((-1.05, 0, 2.4), (-1.05, sy * 0.16, 2.85), 0.05, DARK, r2=0.04)
    rod((-2.19, 0, 3.11), (0.82, 0, 1.76), 0.07, WOOD, r2=0.045, rings=8)
    box((-2.15, 0, 3.02), (0.36, 0.32, 0.32), STONE, 0.08, 2, rot=(0, 0.42, 0))
    rod((0.8, 0, 1.76), (0.8, 0, 1.08), 0.014, DARK, seg=5)
    rod((0.8, 0, 0.82), (0.8, 0, 1.1), 0.15, WOOD, r2=0.19, seg=12, rings=2, bevel=0.02)
    for z in (0.88, 1.04):
        torus((0.8, 0, z), 0.17 + (z - 0.82) * 0.14, 0.018, DARK)
    obj = join("well")
    bake_and_export([obj], "well.glb")


def shed(name, w, h, d, wall, door=True):
    start()
    box((0, 0, h / 2), (w, d, h), wall, 0.08, 5)
    box((0, 0, 0.06), (w + 0.12, d + 0.12, 0.12), STONE, 0.04, 3)
    if door:
        box((0, -d / 2 - 0.01, h * 0.34), (w * 0.34, 0.06, h * 0.62), HOLE, 0.03, 0)
        box((0, -d / 2 - 0.02, h * 0.66), (w * 0.42, 0.07, 0.06), DARK, 0.02, 0)
        # a little ramp up to the door
        box((0, -d / 2 - 0.3, 0.07), (w * 0.3, 0.5, 0.04), PLANK, 0.015, 0, rot=(0.2, 0, 0))
    box((0, 0, h - 0.02), (w + 0.3, d + 0.3, 0.08), DARK, 0.03, 2)
    thatch((0, 0), (w / 2 + 0.36, d / 2 + 0.36), w * 0.22, h, h * 0.8, THATCH, thick=0.18, tiers=3, nx=20, ny=16)
    obj = join(name)
    bake_and_export([obj], f"{name}.glb", straw_above=h)


def doghouse():
    start()
    box((0, 0, 0.45), (1.05, 1.25, 0.85), WALL, 0.1, 5)
    box((0, 0, 0.05), (1.2, 1.4, 0.1), STONE, 0.04, 3)
    # the ridge runs front to back
    thatch((0, 0), (0.95, 0.85), 0.3, 0.84, 0.72, THATCH, thick=0.18, tiers=3, nx=18, ny=16, turn=math.pi / 2)
    box((0, -0.63, 0.3), (0.44, 0.06, 0.44), HOLE, 0.0, 0)
    rod((0, -0.6, 0.52), (0, -0.66, 0.52), 0.22, HOLE, seg=16)
    rod((0.95, -0.75, 0.0), (0.95, -0.75, 0.14), 0.15, CLAY, r2=0.2, seg=12, bevel=0.02)
    obj = join("doghouse")
    bake_and_export([obj], "doghouse.glb", straw_above=0.85)


def windmill():
    start()
    ball((0, 0, 0.12), (2.2, 2.2, 0.5), MOUND, 24)
    for x, y in ((1.5, -0.9), (-1.2, -1.4), (0.4, 1.7)):
        ball((x, y, 0.3), (0.28, 0.26, 0.2), STONE, 10)
    # tapering eight-sided tower of planks, banded
    rod((0, 0, 0.4), (0, 0, 4.0), 1.35, PLANK, r2=0.85, seg=8, rings=10, bevel=0.05)
    for z in (1.0, 2.0, 3.0):
        r = 1.35 - (z - 0.4) / 3.6 * 0.5 + 0.03
        rod((0, 0, z - 0.04), (0, 0, z + 0.04), r, DARK, r2=r - 0.012, seg=8)
    for i in range(8):
        a = (i + 0.5) / 8 * math.tau
        rod((math.cos(a) * 1.3, math.sin(a) * 1.3, 0.45), (math.cos(a) * 0.84, math.sin(a) * 0.84, 3.98), 0.035, DARK, seg=5, rings=4)
    box((0, -1.2, 0.95), (0.62, 0.1, 1.12), DEEP, 0.07, 2, rot=(-0.14, 0, 0))
    box((0, -1.25, 0.95), (0.03, 0.03, 1.0), BLUE, 0.0, 0, rot=(-0.14, 0, 0))
    box((0, -0.99, 2.5), (0.42, 0.1, 0.42), GLASS, 0.05, 1, rot=(-0.14, 0, 0))
    box((0, -1.01, 2.5), (0.5, 0.06, 0.06), DARK, 0.0, 0, rot=(-0.14, 0, 0))
    # cap
    rod((0, 0, 3.94), (0, 0, 4.1), 0.98, DARK, r2=1.16, seg=8, bevel=0.03)
    rod((0, 0, 4.05), (0, 0, 5.25), 1.3, THATCH, r2=0.04, seg=16, rings=7)
    ball((0, 0, 5.24), 0.1, DARK, 8)
    rod((0, -0.7, 3.75), (0, -1.4, 3.75), 0.09, DARK, seg=8)
    body = join("body")
    # sails, a separate piece so the game can turn them about the hub
    hub = Vector((0, -1.42, 3.75))
    ball(hub, 0.17, DARK, 10)
    for i in range(4):
        a = i * math.pi / 2
        up = Vector((math.sin(a), 0, math.cos(a)))
        side = Vector((math.cos(a), 0, -math.sin(a)))
        rod(hub, hub + up * 2.7, 0.05, DARK, r2=0.035, seg=6, rings=6)
        box(hub + up * 1.62 + side * 0.3 + Vector((0, -0.02, 0)), (0.52, 0.035, 2.0), SAIL, 0.012, 3, rot=(0, a, 0))
        for k in (0.8, 1.4, 2.0, 2.55):
            box(hub + up * k + side * 0.3 + Vector((0, -0.05, 0)), (0.58, 0.03, 0.045), WOOD, 0.0, 0, rot=(0, a, 0))
    sails = join("sails", origin=hub)
    bake_and_export([body, sails], "windmill.glb", straw_above=4.1)


BUILD = dict(
    well=well,
    doghouse=doghouse,
    windmill=windmill,
    henhouse=lambda: shed("henhouse", 1.7, 1.1, 1.3, WALL),
    pigsty=lambda: shed("pigsty", 1.8, 1.0, 1.2, PLANK),
    hutch=lambda: shed("hutch", 1.6, 0.8, 0.9, PLANK),
)
for name, make in BUILD.items():
    if ONLY and name not in ONLY:
        continue
    make()
