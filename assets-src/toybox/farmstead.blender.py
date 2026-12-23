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


def tree(name, crown, lean=0.0):
    """A fruit tree: a bent trunk with a branch, and a crown of soft lumps. The crown is its own
    piece (white, tinted by the game to the season) so it can sway."""
    start()
    rod((0, 0, 0), (lean * 0.5, 0, 0.75), 0.24, BARK, r2=0.17, seg=9, rings=4)
    rod((lean * 0.5, 0, 0.7), (lean, 0.05, 1.45), 0.175, BARK, r2=0.12, seg=9, rings=4)
    rod((lean * 0.6, 0, 0.9), (lean + 0.55, -0.2, 1.5), 0.09, BARK, r2=0.06, seg=7, rings=2)
    rod((lean * 0.7, 0, 1.0), (lean - 0.5, 0.25, 1.55), 0.08, BARK, r2=0.05, seg=7, rings=2)
    for a in range(5):
        t = a / 5 * math.tau
        ball((math.cos(t) * 0.26, math.sin(t) * 0.26, 0.04), (0.14, 0.14, 0.08), BARK, 8)
    trunk = join("trunk")
    blob([((x + lean, y, z), r) for (x, y, z), r in crown], LEAF)
    top = join("crown", origin=(lean, 0, 1.3))
    bake_and_export([trunk, top], f"{name}.glb")


def haystack():
    start()
    # a round stook: each tier of straw overhangs the one below
    prof = []
    tiers = 5
    for k in range(tiers):
        z0 = 0.05 + k * 0.46
        r0 = 1.16 * (1 - (k / tiers) ** 1.35) + 0.12
        r1 = 1.16 * (1 - ((k + 1) / tiers) ** 1.35) + 0.02
        prof += [(r0 + 0.07, z0), (r0, z0 + 0.1), ((r0 + r1) / 2 + 0.04, z0 + 0.3), (r1, z0 + 0.5)]
    prof.append((0.03, 2.55))
    lathe(prof, STRAW, seg=30, wobble=0.07)
    lathe([(1.2, 0.0), (1.23, 0.1), (1.12, 0.16)], STRAW_D, seg=30, wobble=0.05, seed=3.0)
    rod((0, 0, 2.3), (0, 0, 2.9), 0.035, DARK, seg=6)
    # loose straws, and a pitchfork leaning on it
    for i, a in enumerate((0.3, 1.5, 2.6, 3.9, 5.1, 0.9, 4.4)):
        r = 1.05 - (i % 3) * 0.22
        z = 0.5 + (i % 3) * 0.55
        rod((math.cos(a) * r, math.sin(a) * r, z), (math.cos(a) * (r + 0.32), math.sin(a) * (r + 0.32), z - 0.16), 0.02, THATCH_L, seg=4)
    rod((1.15, -0.9, 0.0), (0.55, -0.45, 1.9), 0.035, WOOD, seg=6, rings=3)
    for dx in (-0.09, 0, 0.09):
        rod((0.55 + dx, -0.45, 1.9), (0.42 + dx * 1.6, -0.36, 2.32), 0.015, DARK, seg=4)
    box((0.55, -0.45, 1.9), (0.24, 0.04, 0.04), DARK, 0.0, 0)
    obj = join("haystack")
    bake_and_export([obj], "haystack.glb", straw_above=0.0)


def scarecrow():
    """Опудало: a straw man in an embroidered shirt and a bryl, with a crow that is not afraid of him."""
    start()
    rod((0, 0, 0), (0, 0, 1.9), 0.05, WOOD, r2=0.04, seg=7, rings=5)
    rod((-0.8, 0, 1.3), (0.8, 0, 1.3), 0.035, WOOD, seg=6)
    # shirt: body and sleeves
    box((0, 0, 1.12), (0.62, 0.34, 0.8), WALL, 0.12, 4)
    for sx in (-1, 1):
        rod((sx * 0.22, 0, 1.33), (sx * 0.7, 0, 1.27), 0.14, WALL, r2=0.11, seg=10, rings=3)
        rod((sx * 0.66, 0, 1.275), (sx * 0.74, 0, 1.265), 0.125, RED, seg=10)
        for k in range(5):
            a = k / 5 * math.tau
            rod((sx * 0.74, 0, 1.265), (sx * 0.95, math.cos(a) * 0.08, 1.24 + math.sin(a) * 0.08), 0.02, THATCH_L, seg=4)
    # embroidery down the chest, a red sash, straw at the hem
    box((0, -0.175, 1.24), (0.13, 0.03, 0.5), RED, 0.01, 0)
    for z in (1.08, 1.2, 1.32, 1.44):
        box((0, -0.19, z), (0.05, 0.02, 0.05), BLACK, 0.0, 0)
    box((0, 0, 0.8), (0.66, 0.38, 0.1), RED, 0.04, 1)
    box((0.26, -0.2, 0.66), (0.1, 0.04, 0.24), RED, 0.02, 0)
    for k in range(9):
        a = k / 9 * math.tau
        rod((math.cos(a) * 0.22, math.sin(a) * 0.12, 0.76), (math.cos(a) * 0.3, math.sin(a) * 0.17, 0.52), 0.022, THATCH_L, seg=4)
    # head of sackcloth, button eyes, a stitched smile
    ball((0, 0, 1.78), 0.28, BURLAP, 16)
    for sx in (-1, 1):
        ball((sx * 0.1, -0.25, 1.83), 0.045, BLACK, 8)
    for i in range(5):
        x = (i - 2) * 0.05
        box((x, -0.265 + abs(x) * 0.25, 1.7 + (x * x) * 6), (0.035, 0.02, 0.02), BLACK, 0.0, 0)
    ball((0, -0.28, 1.76), 0.04, RED, 8)
    # bryl
    rod((0, 0, 1.97), (0, 0, 2.01), 0.56, THATCH, r2=0.5, seg=18, rings=1)
    rod((0, 0, 2.0), (0, 0, 2.22), 0.27, THATCH, r2=0.21, seg=14, rings=2, bevel=0.03)
    torus((0, 0, 2.04), 0.265, 0.025, RED)
    for k in range(7):
        a = k / 7 * math.tau + 0.3
        rod((math.cos(a) * 0.2, math.sin(a) * 0.2, 1.96), (math.cos(a) * 0.36, math.sin(a) * 0.36, 1.84), 0.018, THATCH_L, seg=4)
    # the crow
    ball((0.56, 0, 1.47), (0.1, 0.14, 0.1), BLACK, 10)
    ball((0.56, -0.12, 1.56), 0.07, BLACK, 8)
    rod((0.56, -0.17, 1.55), (0.56, -0.27, 1.53), 0.03, ("beak", "#f2a020"), r2=0.004, seg=6)
    rod((0.56, 0.1, 1.46), (0.56, 0.28, 1.4), 0.06, BLACK, r2=0.02, seg=6)
    obj = join("scarecrow")
    bake_and_export([obj], "scarecrow.glb")


def barrel():
    start()
    lathe([(0.3, 0.0), (0.345, 0.12), (0.385, 0.4), (0.345, 0.68), (0.31, 0.8), (0.28, 0.8), (0.27, 0.75), (0.0, 0.75)][:-1], WOOD, seg=18, wobble=0.0)
    for z, r in ((0.12, 0.35), (0.4, 0.39), (0.68, 0.35)):
        torus((0, 0, z), r, 0.022, DARK)
    for k in range(9):
        a = k / 9 * math.tau
        rod((math.cos(a) * 0.3, math.sin(a) * 0.3, 0.02), (math.cos(a) * 0.31, math.sin(a) * 0.31, 0.8), 0.006, DARK, seg=3)
    # a wooden dipper hung on the rim
    rod((0.3, 0, 0.82), (0.5, 0, 0.6), 0.02, PLANK, seg=5)
    ball((0.52, 0, 0.55), (0.09, 0.09, 0.07), PLANK, 8)
    obj = join("barrel")
    bake_and_export([obj], "barrel.glb")


PETAL_COLOURS = ["#ff8f00", "#fdd835", "#ff6f00", "#ffee58", "#ff5722"]


def flowerbed():
    start()
    for sy in (-1, 1):
        box((0, sy * 0.38, 0.16), (2.0, 0.07, 0.32), PLANK, 0.02, 3)
    for sx in (-1, 1):
        box((sx * 0.97, 0, 0.16), (0.07, 0.7, 0.32), PLANK, 0.02, 2)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box((sx * 0.97, sy * 0.38, 0.19), (0.11, 0.11, 0.4), DARK, 0.025, 0)
    box((0, 0, 0.22), (1.86, 0.7, 0.16), BEDSOIL, 0.04, 3)
    # чорнобривці
    for i, colour in enumerate(PETAL_COLOURS * 2):
        x = -0.78 + i * 0.173
        y = 0.16 if i % 2 else -0.14
        h = 0.26 + (i * 7 % 5) * 0.03
        rod((x, y, 0.28), (x, y, 0.28 + h), 0.018, STEM, seg=5)
        ball((x - 0.06, y, 0.28 + h * 0.45), (0.07, 0.03, 0.03), STEM, 6)
        petal = (f"petal_{i % 5}", colour)
        ball((x, y, 0.3 + h), (0.1, 0.1, 0.07), petal, 10)
        for k in range(6):
            a = k / 6 * math.tau
            ball((x + math.cos(a) * 0.08, y + math.sin(a) * 0.08, 0.29 + h), (0.055, 0.055, 0.04), petal, 6)
    obj = join("flowerbed")
    bake_and_export([obj], "flowerbed.glb")


def kalyna():
    """A viburnum bush: white blossom and red berries are both on it; the game shows what the season has."""
    start()
    for a in range(4):
        t = a / 4 * math.tau + 0.4
        rod((math.cos(t) * 0.08, math.sin(t) * 0.08, 0), (math.cos(t) * 0.3, math.sin(t) * 0.3, 0.55), 0.04, BARK, r2=0.025, seg=6)
    blob([((0, 0, 0.72), 0.58), ((0.42, -0.2, 0.6), 0.42), ((-0.4, 0.15, 0.58), 0.42), ((0.05, 0.35, 0.78), 0.4), ((-0.1, -0.3, 0.95), 0.36)], LEAF, voxel=0.07)
    spots = [(0.2, -0.45, 1.12), (-0.42, -0.25, 0.86), (0.62, -0.3, 0.8), (0.05, -0.62, 0.66), (-0.62, 0.1, 0.62), (0.3, 0.25, 1.2), (-0.15, 0.2, 1.3)]
    for i, (x, y, z) in enumerate(spots):
        for k in range(6):
            a = k / 6 * math.tau + i
            ball((x + math.cos(a) * 0.07, y + math.sin(a) * 0.05, z - 0.03 - (k % 2) * 0.06), 0.055, BERRY, 7)
        ball((x, y, z + 0.03), (0.15, 0.15, 0.07), BLOSSOM, 9)
    obj = join("kalyna")
    bake_and_export([obj], "kalyna.glb")


CROWN_A = [((0, 0, 2.0), 0.95), ((0.6, 0.15, 2.55), 0.62), ((-0.65, -0.1, 2.35), 0.6), ((0.1, -0.55, 2.35), 0.58), ((0.05, 0.6, 2.2), 0.6), ((-0.1, 0.05, 2.85), 0.55)]
CROWN_B = [((0, 0, 1.95), 0.85), ((0.55, -0.25, 2.3), 0.66), ((-0.5, 0.3, 2.45), 0.68), ((0.15, 0.45, 2.75), 0.5), ((-0.55, -0.4, 2.05), 0.5)]

BUILD = dict(
    tree_a=lambda: tree("tree-a", CROWN_A, 0.12),
    tree_b=lambda: tree("tree-b", CROWN_B, -0.18),
    haystack=haystack,
    scarecrow=scarecrow,
    barrel=barrel,
    flowerbed=flowerbed,
    kalyna=kalyna,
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
