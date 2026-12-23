"""Finishes icons rendered by icons.blender.py / items.blender.py for the game.

Blender's Workbench render comes out a little dull, so each PNG is brightened, then saved as WebP
(a third of the size) next to it and the PNG removed.

    uv run --with pillow python assets-src/toybox/finish_icons.py public/icons/item-egg.png ...

Pass --keep-colours for files that were already brightened and only need converting.
"""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance

args = [a for a in sys.argv[1:] if not a.startswith("--")]
brighten = "--keep-colours" not in sys.argv
for name in args:
    src = Path(name)
    im = Image.open(src).convert("RGBA")
    if brighten:
        alpha = im.getchannel("A")
        rgb = im.convert("RGB").point(lambda v: round(255 * ((v / 255) ** 0.72)))   # lift the midtones
        rgb = ImageEnhance.Color(rgb).enhance(1.45)
        rgb = ImageEnhance.Contrast(rgb).enhance(1.06)
        rgb = rgb.point(lambda v: min(255, round(v * 255 / 208)))                    # whites to white
        im = Image.merge("RGBA", (*rgb.split(), alpha))
    im.save(src.with_suffix(".webp"), "WEBP", quality=88, method=6)
    src.unlink()
    print(src.with_suffix(".webp"))
