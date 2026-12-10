"""Draw the night market's stalls on the bridge and the things you can take home (plan-2.0.md J19), by hand.

Row 0, eight 22 by 40 pictures: for each stall a back (two poles and its striped awning, lanterns hung from it) and a
front (the counter and its wares), so the keeper stands between them:
  lantern  red awning, paper lanterns on the counter
  sugar    amber awning, a sugar painting on its slab and figures on sticks in a straw bundle
  books    green awning, old books spine out
  flowers  pink awning, two buckets of flowers
Row 1, four 10 by 12 things to take home: a paper lantern, a sugar bird on a stick, a little book, a stem in a jar.

Writes assets/sprites/market.png, read by app/renderer/game/StreetScene.ts and CafeScene.ts; where the pictures are
is app/renderer/game/market.ts.
Run: py -3.12 scripts/art/market.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/sprites'
W, H = 22, 40
KW, KH = 10, 12

WOOD = (120, 82, 50, 255)
WOOD_DARK = (84, 56, 34, 255)
WOOD_LIGHT = (160, 116, 72, 255)
WHITE = (240, 236, 226, 255)
RED = (196, 52, 44, 255)
RED_DARK = (140, 34, 30, 255)
GLOW = (255, 214, 120, 255)
AMBER = (222, 150, 40, 255)
AMBER_LIGHT = (246, 196, 90, 255)
STRAW = (214, 186, 110, 255)
GREEN = (70, 130, 84, 255)
PINK = (226, 128, 160, 255)
SPINES = [(168, 64, 56, 255), (64, 96, 150, 255), (86, 130, 76, 255), (196, 160, 84, 255), (120, 80, 130, 255)]
BLOOMS = [(236, 170, 190, 255), (240, 214, 120, 255), (230, 96, 80, 255), (250, 250, 240, 255)]
LEAF = (80, 140, 70, 255)
TIN = (150, 156, 166, 255)
GLASS = (190, 214, 226, 255)

AWNING = {'lantern': RED, 'sugar': AMBER, 'books': GREEN, 'flowers': PINK}


def lantern(d, x, y, small=False):
    """A round red paper lantern hanging at (x, y), its glow inside and a tassel below."""
    if small:
        d.rectangle((x - 1, y, x + 1, y + 2), fill=RED)
        d.point((x, y + 1), fill=GLOW)
        d.point((x, y + 3), fill=AMBER)
        return
    d.point((x, y), fill=WOOD_DARK)
    d.rectangle((x - 2, y + 1, x + 2, y + 4), fill=RED)
    d.line((x - 1, y + 1, x + 1, y + 1), fill=RED_DARK)
    d.line((x, y + 2, x, y + 3), fill=GLOW)
    d.line((x, y + 5, x, y + 6), fill=AMBER)


def back(stall):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.line((1, 3, 1, 39), fill=WOOD_DARK)
    d.line((20, 3, 20, 39), fill=WOOD_DARK)
    # The awning, striped, its scalloped edge.
    for x in range(0, W):
        d.line((x, 0, x, 4), fill=AWNING[stall] if (x // 3) % 2 == 0 else WHITE)
    for x in range(0, W, 3):
        d.point((x + 1, 5), fill=AWNING[stall])
    d.line((0, 0, W - 1, 0), fill=WOOD_DARK)
    if stall == 'lantern':
        lantern(d, 4, 6)
        lantern(d, 17, 6)
    return img


def front(stall):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # The counter.
    d.rectangle((0, 26, 21, 39), fill=WOOD)
    d.line((0, 26, 21, 26), fill=WOOD_LIGHT)
    d.line((0, 39, 21, 39), fill=WOOD_DARK)
    d.line((7, 28, 7, 38), fill=WOOD_DARK)
    d.line((14, 28, 14, 38), fill=WOOD_DARK)
    if stall == 'lantern':
        for x in (3, 8, 13, 18):
            lantern(d, x, 22, small=x % 2 == 1)
            if x % 2 == 0:
                d.rectangle((x - 1, 22, x + 1, 25), fill=RED)
                d.point((x, 23), fill=GLOW)
    elif stall == 'sugar':
        d.rectangle((2, 23, 11, 25), fill=WHITE)
        d.line((4, 24, 9, 24), fill=AMBER)
        d.point((6, 23), fill=AMBER)
        d.rectangle((15, 22, 18, 25), fill=STRAW)
        for x, top in ((15, 17), (17, 15), (18, 18)):
            d.line((x, top + 2, x, 22), fill=WHITE)
            d.rectangle((x - 1, top, x + 1, top + 1), fill=AMBER_LIGHT)
    elif stall == 'books':
        x = 1
        for i, h in enumerate((4, 5, 3, 5, 4, 5, 3, 4)):
            d.rectangle((x, 26 - h, x + 1, 25), fill=SPINES[i % len(SPINES)])
            x += 2 if i % 3 else 3
    else:
        for bx in (2, 12):
            d.rectangle((bx, 21, bx + 7, 25), fill=TIN)
            for i, fx in enumerate(range(bx + 1, bx + 7, 2)):
                d.line((fx, 18, fx, 20), fill=LEAF)
                d.rectangle((fx - 1, 16, fx, 17), fill=BLOOMS[(i + bx) % len(BLOOMS)])
    return img


def keepsake(stall):
    img = Image.new('RGBA', (KW, KH), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if stall == 'lantern':
        d.line((5, 0, 5, 1), fill=WOOD_DARK)
        d.ellipse((1, 2, 8, 8), fill=RED)
        d.line((2, 3, 7, 3), fill=RED_DARK)
        d.rectangle((4, 4, 5, 6), fill=GLOW)
        d.line((5, 9, 5, 11), fill=AMBER)
    elif stall == 'sugar':
        d.line((5, 6, 5, 11), fill=WHITE)
        d.ellipse((2, 1, 8, 6), outline=AMBER)
        d.line((3, 3, 7, 3), fill=AMBER_LIGHT)
        d.point((8, 1), fill=AMBER)
        d.point((1, 5), fill=AMBER)
    elif stall == 'books':
        d.rectangle((2, 3, 7, 11), fill=SPINES[1])
        d.line((2, 3, 2, 11), fill=(40, 60, 100, 255))
        d.line((4, 5, 6, 5), fill=GLOW)
    else:
        d.rectangle((3, 7, 7, 11), fill=GLASS)
        d.line((3, 11, 7, 11), fill=TIN)
        d.line((5, 3, 5, 7), fill=LEAF)
        d.point((6, 5), fill=LEAF)
        d.rectangle((4, 1, 6, 3), fill=BLOOMS[0])
        d.point((5, 2), fill=BLOOMS[1])
    return img


def main():
    stalls = ['lantern', 'sugar', 'books', 'flowers']
    sheet = Image.new('RGBA', (W * 8, H + KH), (0, 0, 0, 0))
    for i, s in enumerate(stalls):
        sheet.alpha_composite(back(s), (i * 2 * W, 0))
        sheet.alpha_composite(front(s), ((i * 2 + 1) * W, 0))
        sheet.alpha_composite(keepsake(s), (i * KW, H))
    sheet.save(OUT / 'market.png')
    print('wrote market.png')


if __name__ == '__main__':
    main()
