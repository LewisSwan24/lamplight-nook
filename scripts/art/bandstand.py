"""Draw the little stage by the river (plan-2.1.md K6) in each look it has as the second year's story builds it, and the
band's instruments.

All by hand, nothing from a pack. Six looks, each built on the one before:
  posts    four posts in the ground and a rope round them
  deck     a floor of old boards on trestles
  roof     a plain wooden roof on four posts
  painted  the roof in the tower's blue, a row of fish along the front, one of them looking back
  lamps    a lamp at each corner
  open     bunting along the eaves
and a seventh frame, `lights`: the lamps' glow, laid over the stage after dark.

Writes, into assets/sprites/:
  bandstand.png     the seven frames side by side
  band-things.png   the drums, the accordion, the harmonica and the horn
  bandstand.json    the frame size, the frames' names in order, where feet stand, and where each thing is on its picture
Run: py -3.12 scripts/art/bandstand.py
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / 'assets' / 'sprites'
W, H = 96, 66
STAGES = ['posts', 'deck', 'roof', 'painted', 'lamps', 'open']
FLOOR = 52
EAVES = 17
POSTS = (7, 32, 62, 87)

INK = (62, 44, 34, 255)
WOOD = (164, 122, 78, 255)
WOOD_LIGHT = (190, 148, 98, 255)
WOOD_DARK = (120, 84, 54, 255)
POLE = (176, 140, 96, 255)
ROPE = (214, 196, 150, 255)
BLUE = (64, 76, 104, 255)
BLUE_LIGHT = (88, 104, 136, 255)
BLUE_DARK = (46, 54, 78, 255)
CREAM = (236, 228, 204, 255)
FISH = (226, 140, 84, 255)
FISH_BACK = (240, 206, 110, 255)
IRON = (52, 50, 58, 255)
LAMP = (250, 214, 120, 255)
GLOW = (255, 206, 120, 70)
FLAGS = [(200, 72, 60, 255), (240, 206, 110, 255), (104, 150, 96, 255), (88, 104, 160, 255)]


def posts(d):
    for x in POSTS:
        d.rectangle((x - 1, 42, x + 1, H - 2), fill=WOOD, outline=INK)
    for a, b in zip(POSTS, POSTS[1:]):
        for x in range(a + 2, b - 1):
            # The rope hangs a little between two posts.
            t = (x - a) / (b - a)
            d.point((x, 45 + round(12 * t * (1 - t))), fill=ROPE)


def deck(d):
    d.rectangle((2, FLOOR, W - 3, FLOOR + 4), fill=WOOD_LIGHT, outline=INK)
    for x in range(10, W - 4, 9):
        d.line((x, FLOOR + 1, x, FLOOR + 3), fill=WOOD)
    d.rectangle((4, FLOOR + 5, W - 5, H - 2), fill=WOOD_DARK, outline=INK)
    for x in range(8, W - 6, 7):
        d.line((x, FLOOR + 6, x, H - 3), fill=INK)


def roof(d, top, light, dark):
    for x in POSTS:
        d.rectangle((x - 1, EAVES, x + 1, FLOOR - 1), fill=POLE, outline=INK)
    # The back rail, behind whoever stands there.
    d.line((POSTS[0] + 2, 40, POSTS[-1] - 2, 40), fill=WOOD_DARK)
    for i in range(14):
        inset = round((13 - i) * 2.4)
        d.line((1 + inset, 2 + i, W - 2 - inset, 2 + i), fill=light if i % 4 == 1 else top)
        d.point((1 + inset, 2 + i), fill=INK)
        d.point((W - 2 - inset, 2 + i), fill=INK)
    d.line((32, 1, W - 33, 1), fill=INK)
    d.rectangle((0, 16, W - 1, 18), fill=dark, outline=INK)


def fish(d, x, y, colour, right=False):
    """Five pixels of fish: a body, a tail and an eye."""
    s = 1 if right else -1
    d.line((x - 2, y, x + 2, y), fill=colour)
    d.line((x - 1, y - 1, x + 1, y - 1), fill=colour)
    d.line((x - 1, y + 1, x + 1, y + 1), fill=colour)
    for dy in (-1, 1):
        d.point((x - 3 * s, y + dy), fill=colour)
    d.point((x + s, y - 1), fill=INK)


def painted(d):
    roof(d, BLUE, BLUE_LIGHT, BLUE_DARK)
    d.rectangle((4, FLOOR + 5, W - 5, H - 2), fill=BLUE_LIGHT, outline=INK)
    for i, x in enumerate(range(12, W - 8, 12)):
        fish(d, x, FLOOR + 8, FISH_BACK if i == 4 else FISH, right=i == 4)


def lamps(d):
    for x in (POSTS[0] - 4, POSTS[1], POSTS[2], POSTS[-1] + 4):
        d.line((x, 19, x, 20), fill=IRON)
        d.rectangle((x - 1, 21, x + 1, 24), fill=LAMP, outline=IRON)


def bunting(d):
    for i, x in enumerate(range(3, W - 4, 7)):
        c = FLAGS[i % len(FLAGS)]
        d.line((x, 19, x + 4, 19), fill=c)
        d.line((x + 1, 20, x + 3, 20), fill=c)
        d.point((x + 2, 21), fill=c)


def frame(stage):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    n = STAGES.index(stage)
    if n == 0:
        posts(d)
        return img
    deck(d)
    if n == 2:
        roof(d, WOOD, WOOD_LIGHT, WOOD_DARK)
    if n >= 3:
        painted(d)
    if n >= 5:
        bunting(d)
    if n >= 4:
        lamps(d)
    return img


def lights():
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for x in (POSTS[0] - 4, POSTS[1], POSTS[2], POSTS[-1] + 4):
        for r, a in ((9, 26), (6, 46), (3, 90)):
            ring = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            ImageDraw.Draw(ring).ellipse((x - r, 23 - r, x + r, 23 + r), fill=(*GLOW[:3], a))
            img.alpha_composite(ring)
        ImageDraw.Draw(img).rectangle((x, 22, x, 23), fill=(255, 240, 190, 255))
    return img


# The instruments, a character a pixel.
PIXELS = {'.': None, 'x': INK, 'w': CREAM, 'r': (188, 62, 52, 255), 'R': (142, 42, 38, 255), 'b': BLUE_LIGHT, 'B': BLUE, 'g': (214, 170, 78, 255), 'G': (164, 122, 48, 255), 's': (196, 196, 190, 255), 'S': (138, 138, 134, 255)}
THINGS = {
    # Three oil drums, the big one in the middle.
    'drums': ['......xxxxxxxx......', '......xwwwwwwx......', '.xxxxxxwwwwwwxxxxxx.', '.xwwwwxxxxxxxxwwwwx.', '.xxxxxxrrrrrrxxxxxx.', '.xbbbbxrrrrrrxbbbbx.',
              '.xbbbbxRRRRRRxbbbbx.', '.xBBBBxrrrrrrxBBBBx.', '.xbbbbxrrrrrrxbbbbx.', '.xxxxxxxxxxxxxxxxxx.'],
    'accordion': ['xxx....xxx', 'xrxxxxxxrx', 'xrwRwRwRrx', 'xrwRwRwRrx', 'xrwRwRwRrx', 'xrxxxxxxrx', 'xxx....xxx'],
    'accordion-in': ['..xxxxxx..', '..xrxxrx..', '..xrwRrx..', '..xrwRrx..', '..xrwRrx..', '..xrxxrx..', '..xxxxxx..'],
    'harmonica': ['xxxxxx', 'xsSsSx', 'xxxxxx'],
    'horn': ['.......xx', '..xxx.xgx', 'xxgggxggx', 'gGxxxGggx', 'xxgggxggx', '..xxx.xgx', '.......xx'],
}


def main():
    sheet = Image.new('RGBA', (W * (len(STAGES) + 1), H), (0, 0, 0, 0))
    for i, s in enumerate(STAGES):
        sheet.paste(frame(s), (i * W, 0))
    sheet.paste(lights(), (len(STAGES) * W, 0))
    sheet.save(OUT / 'bandstand.png', optimize=True)
    width = sum(len(rows[0]) for rows in THINGS.values())
    things = Image.new('RGBA', (width, max(len(r) for r in THINGS.values())), (0, 0, 0, 0))
    at, x0 = {}, 0
    for name, rows in THINGS.items():
        assert len({len(r) for r in rows}) == 1, name
        for y, row in enumerate(rows):
            for x, c in enumerate(row):
                if PIXELS[c]:
                    things.putpixel((x0 + x, y), PIXELS[c])
        at[name] = [x0, 0, len(rows[0]), len(rows)]
        x0 += len(rows[0])
    things.save(OUT / 'band-things.png', optimize=True)
    (OUT / 'bandstand.json').write_text(json.dumps({'w': W, 'h': H, 'stages': [*STAGES, 'lights'], 'floor': FLOOR + 2, 'things': at}, indent=2) + '\n', encoding='utf-8')
    print('wrote bandstand.png, band-things.png and bandstand.json')


if __name__ == '__main__':
    main()
