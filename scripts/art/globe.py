"""The bookshop's globe turning (plan-2.0.md J26), 8 frames side by side, each 13x15.

The globe is the one in the bookshop's corner (bookshop.GLOBE, from Modern Interiors' 5_Classroom_and_library). Each
frame rolls the land and sea inside the outline one step further round, row by row, so the outline, the brass meridian
and the stand stay where they are and the picture lies exactly over the one in the room. A full turn is 8 frames.
Reads the raw packs from assets/vendor/ (not in the repo) and writes assets/sprites/globe.png.
Run: py -3.12 scripts/art/globe.py
"""
from PIL import Image

import bookshop
import scene

# Where the globe and its stand are in bookshop.GLOBE (the left part of that cut is the end of a stool).
CROP = (17, 0, 30, 15)
FRAMES = 8


# The globe's sea and land, each in three shades: lit, middle, and the side turned away.
SEA = [(155, 209, 236, 255), (83, 174, 219, 255), (68, 123, 206, 255)]
LAND = [(205, 244, 139, 255), (164, 220, 119, 255), (121, 202, 101, 255)]


def frame(globe, step):
    """Roll which pixels are land and which are sea; each pixel keeps its own shade, so the light stays put."""
    out = globe.copy()
    for y in range(globe.height):
        xs = [x for x in range(globe.width) if globe.getpixel((x, y)) in SEA + LAND]
        if len(xs) < 2:
            continue
        land = [globe.getpixel((x, y)) in LAND for x in xs]
        shade = [(SEA + LAND).index(globe.getpixel((x, y))) % 3 for x in xs]
        # Roll by the share of the row the turn has gone, so every row goes once round in a full turn.
        k = round(step * len(xs) / FRAMES)
        for i, x in enumerate(xs):
            out.putpixel((x, y), (LAND if land[(i + k) % len(xs)] else SEA)[shade[i]])
    return out


def build():
    globe = bookshop.GLOBE.convert('RGBA').crop(CROP)
    sheet = Image.new('RGBA', (globe.width * FRAMES, globe.height))
    for i in range(FRAMES):
        sheet.paste(frame(globe, i), (i * globe.width, 0))
    sheet.save(scene.OUT / 'globe.png')
    return sheet


if __name__ == '__main__':
    build()
    print('built globe.png')
