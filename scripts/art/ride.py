"""A boat ride up the river (plan-2.0.md J30), drawn by hand: what you see from the water.

  bank        the far bank in one long strip, BANK_W x 100: a stone embankment along the bottom, and on it the backs of
              the town from the cafe at the left to the dock at the right. Willows before the cafe; the first street's
              seven shops, a garden between the workshop and the bakery; the bridge's arch where the canal comes out;
              the flower shop, the clock tower and the bookshop; two trees, the dock, reeds after it
  lights      the same size, only the windows' and lamps' glow, laid over the bank at dusk
  rideboat-0, -1
              56x26, the rowing boat going left: a lantern on a pole at the bow, you sitting in the middle, the old
              angler (riverlife.py's straw hat and green jacket) rowing at the stern, oars forward and pulled back
  reeds       12x22, a clump of reeds with two bulrush heads, for the near bank going by

Writes assets/sprites/ride.png and ride.json: where each frame is, and where each shop's back is along the bank
(`stops`), which app/renderer/game/ride.ts reads for what the angler says where.
Run: py -3.12 scripts/art/ride.py
"""
import json

from PIL import Image

import flowers as F
from riverlife import C

H = 100
BASE = 84  # the top of the embankment; buildings stand on it
LAYOUT = [  # (id, width), left to right
    ('willows', 112), ('cafe', 96), ('study', 80), ('print', 80), ('studio', 80), ('workshop', 96), ('garden', 48),
    ('bakery', 96), ('post', 88), ('bridge', 72), ('flowershop', 96), ('tower', 48), ('bookshop', 88), ('trees', 64),
    ('dock', 48), ('reedbed', 136),
]
BANK_W = sum(w for _, w in LAYOUT)
STOPS = ['dock', 'bookshop', 'tower', 'flowershop', 'bridge', 'post', 'bakery', 'workshop', 'studio', 'print', 'study', 'cafe']

STONE, STONE_D, STONE_L = (138, 132, 124, 255), (98, 92, 88, 255), (168, 162, 152, 255)
MOSS = (96, 120, 72, 255)
WIN, WIN_D, FRAME = (70, 78, 96, 255), (46, 52, 66, 255), (226, 214, 190, 255)
GLOW, GLOW_S = (255, 214, 120, 255), (255, 236, 170, 200)
WOOD, WOOD_D, WOOD_L = (132, 92, 58, 255), (92, 62, 40, 255), (170, 124, 80, 255)
LEAF, LEAF_D, LEAF_L = (82, 132, 74, 255), (56, 96, 56, 255), (122, 168, 92, 255)
TRUNK = (96, 70, 48, 255)
SACK, SACK_D = (206, 186, 146, 255), (160, 140, 104, 255)


class Canvas:
    def __init__(self, w, h):
        self.img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.px = self.img.load()

    def dot(self, x, y, c):
        if 0 <= x < self.img.width and 0 <= y < self.img.height:
            self.px[x, y] = c

    def fill(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.dot(x, y, c)

    def line(self, x0, y0, x1, y1, c):
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(steps + 1):
            self.dot(round(x0 + (x1 - x0) * i / steps), round(y0 + (y1 - y0) * i / steps), c)

    def box(self, x0, y0, x1, y1, c, edge):
        self.fill(x0, y0, x1, y1, c)
        self.line(x0, y0, x1, y0, edge)
        self.line(x0, y1, x1, y1, edge)
        self.line(x0, y0, x0, y1, edge)
        self.line(x1, y0, x1, y1, edge)


def shade(c, by):
    return (max(0, min(255, int(c[0] * by))), max(0, min(255, int(c[1] * by))), max(0, min(255, int(c[2] * by))), 255)


def embankment(b):
    """Stone blocks in courses along the bottom, moss at the waterline."""
    b.fill(0, BASE, BANK_W - 1, H - 1, STONE)
    b.line(0, BASE, BANK_W - 1, BASE, STONE_L)
    for row, y in enumerate(range(BASE + 4, H, 4)):
        b.line(0, y, BANK_W - 1, y, STONE_D)
        for x in range((row % 2) * 6, BANK_W, 12):
            b.line(x, y - 3, x, y - 1, STONE_D)
    for x in range(0, BANK_W, 3):
        if (x * 7) % 5 < 3:
            b.dot(x, H - 1, MOSS)
            if (x * 11) % 7 < 2:
                b.dot(x, H - 2, MOSS)


def house(b, lights, x, w, height, wall, roof, windows, chimney=None):
    """A building's back: wall, roof with eaves, windows (x offsets) in a row or two, an optional chimney."""
    top = BASE - height
    edge = shade(wall, 0.7)
    b.box(x + 2, top, x + w - 3, BASE - 1, wall, edge)
    for i in range(0, height, 3):
        b.line(x + 3, top + i + 1, x + w - 4, top + i + 1, shade(wall, 0.94))
    # The roof: a band over the top, overhanging, darker at its eave.
    b.fill(x, top - 6, x + w - 1, top - 1, roof)
    b.line(x, top - 1, x + w - 1, top - 1, shade(roof, 0.65))
    b.line(x + 1, top - 6, x + w - 2, top - 6, shade(roof, 1.2))
    for rx in range(x + 2, x + w - 2, 4):
        b.line(rx, top - 5, rx, top - 2, shade(roof, 0.85))
    if chimney is not None:
        cx = x + chimney
        b.box(cx, top - 14, cx + 4, top - 6, shade(wall, 0.85), shade(wall, 0.6))
    rows = [top + 6] if height < 34 else [top + 6, top + 6 + (height - 14) // 2]
    for ry in rows:
        for wx in windows:
            window(b, lights, x + wx, ry)
    return top


def window(b, lights, x, y, w=7, h=8):
    b.box(x, y, x + w - 1, y + h - 1, WIN, FRAME)
    b.line(x + w // 2, y + 1, x + w // 2, y + h - 2, FRAME)
    b.line(x + 1, y + h // 2, x + w - 2, y + h // 2, FRAME)
    b.dot(x + 1, y + 1, WIN_D)
    lights.fill(x + 1, y + 1, x + w - 2, y + h - 2, GLOW)
    lights.line(x + w // 2, y + 1, x + w // 2, y + h - 2, FRAME)
    lights.line(x + 1, y + h // 2, x + w - 2, y + h // 2, FRAME)


def door(b, x):
    b.box(x, BASE - 14, x + 7, BASE - 1, WOOD, WOOD_D)
    b.dot(x + 6, BASE - 7, C['o'])
    # Three steps down the embankment to the water.
    for i in range(3):
        b.fill(x - 1 + i, BASE + 1 + i * 4, x + 8 - i, BASE + 2 + i * 4, STONE_L)


def tree(b, x, top, wide=9):
    """A round crown `wide` across each way from the middle, on a short trunk down to the embankment."""
    tall = wide * 2
    b.fill(x - 1, top + tall - 3, x + 1, BASE - 1, TRUNK)
    for dy in range(tall + 1):
        t = (dy - wide) / wide
        half = round(wide * max(0.0, 1 - t * t) ** 0.5)
        b.line(x - half, top + dy, x + half, top + dy, LEAF_D if dy > tall * 0.7 else LEAF)
    for i in range(0, 2 * wide - 2, 3):
        b.dot(x - wide + 2 + i, top + 3 + (i * 5) % (wide - 1), LEAF_L)


def willow(b, x):
    b.fill(x - 1, BASE - 30, x + 1, BASE - 1, TRUNK)
    for i in range(-10, 11):
        top = BASE - 34 + abs(i) // 2
        b.line(x + i, top, x + i + (1 if i > 0 else -1), top + 22 - abs(i) // 3, LEAF if i % 2 else LEAF_D)


def sacks(b, x, n, c=SACK):
    for i in range(n):
        sx = x + (i % 3) * 6
        sy = BASE - 6 - (i // 3) * 5
        b.box(sx, sy, sx + 5, sy + 5, c, shade(c, 0.75))
        b.dot(sx + 2, sy, shade(c, 0.6))


def bank():
    b, lights = Canvas(BANK_W, H), Canvas(BANK_W, H)
    at = {}
    x = 0
    for name, w in LAYOUT:
        at[name] = (x, w)
        x += w
    embankment(b)

    x, w = at['willows']
    for wx in (x + 24, x + 70):
        willow(b, wx)
    x, w = at['cafe']
    house(b, lights, x, w, 44, (236, 216, 180, 255), (150, 82, 60, 255), [10, 30, 66, 80], chimney=56)
    door(b, x + 46)
    sacks(b, x + 12, 5, (186, 150, 110, 255))
    b.box(x + 70, BASE - 8, x + 76, BASE - 1, WOOD_L, WOOD_D)  # a chair on the back step
    x, w = at['study']
    house(b, lights, x, w, 40, (150, 166, 186, 255), (86, 92, 110, 255), [12, 36, 58])
    for i in range(0, 30, 2):  # ivy up the side
        b.dot(x + 4 + (i % 4), BASE - 2 - i, LEAF_D if i % 4 else LEAF)
    x, w = at['print']
    top = house(b, lights, x, w, 38, (214, 182, 112, 255), (120, 80, 56, 255), [12, 58])
    b.line(x + 24, top + 10, x + 52, top + 10, WOOD_D)  # a line of sheets drying
    for px in range(x + 26, x + 52, 6):
        b.fill(px, top + 11, px + 3, top + 16, (244, 240, 226, 255))
    sacks(b, x + 30, 3, (236, 230, 210, 255))
    x, w = at['studio']
    top = house(b, lights, x, w, 42, (182, 206, 176, 255), (96, 110, 92, 255), [12])
    b.box(x + 28, top + 4, x + 64, top + 22, (140, 176, 200, 255), FRAME)  # the big north window
    lights.fill(x + 29, top + 5, x + 63, top + 21, GLOW_S)
    for cx, c in ((x + 30, (210, 110, 90, 255)), (x + 42, (90, 140, 200, 255)), (x + 54, (230, 200, 90, 255))):
        b.box(cx, BASE - 12, cx + 8, BASE - 1, c, WOOD_D)  # canvases against the wall
    x, w = at['workshop']
    top = house(b, lights, x, w, 40, (168, 124, 84, 255), (92, 70, 52, 255), [12, 72], chimney=40)
    for i in range(top + 2, BASE, 4):
        b.line(x + 3, i, x + w - 4, i, WOOD_D)
    for lx in range(x + 30, x + 60, 4):  # the woodpile
        for ly in range(BASE - 12, BASE, 4):
            b.box(lx, ly, lx + 3, ly + 3, WOOD_L, WOOD_D)
    x, w = at['garden']
    b.fill(x + 2, BASE - 8, x + w - 3, BASE - 1, LEAF_D)
    for fx in range(x + 4, x + w - 4, 5):
        b.dot(fx, BASE - 9, (230, 132, 160, 255))
        b.dot(fx + 2, BASE - 10, (255, 232, 150, 255))
    tree(b, x + 24, BASE - 30, 9)
    for fx, fy in ((x + 20, BASE - 24), (x + 28, BASE - 22), (x + 23, BASE - 18)):
        b.dot(fx, fy, (220, 90, 70, 255))
    x, w = at['bakery']
    top = house(b, lights, x, w, 46, (196, 112, 86, 255), (110, 72, 58, 255), [12, 70])
    for i in range(top + 2, BASE, 3):  # brick courses
        for j in range(x + 3 + (i % 2) * 3, x + w - 4, 6):
            b.dot(j, i, shade((196, 112, 86, 255), 0.8))
    b.box(x + 40, top - 22, x + 46, top - 6, (150, 90, 70, 255), (100, 60, 48, 255))  # the oven's tall chimney
    b.fill(x + 30, BASE - 10, x + 56, BASE - 1, (180, 120, 90, 255))  # the oven's back, a hump
    b.line(x + 32, BASE - 11, x + 54, BASE - 11, (140, 90, 70, 255))
    sacks(b, x + 60, 4, (240, 236, 224, 255))
    x, w = at['post']
    house(b, lights, x, w, 42, (200, 84, 72, 255), (90, 56, 48, 255), [12, 32, 64])
    door(b, x + 48)
    b.box(x + 64, BASE - 10, x + 80, BASE - 4, WOOD, WOOD_D)  # a cart of mail bags
    b.dot(x + 66, BASE - 2, WOOD_D)
    b.dot(x + 78, BASE - 2, WOOD_D)
    sacks(b, x + 65, 3, (196, 180, 150, 255))
    x, w = at['bridge']
    # The canal comes out under an arch in the embankment; the bridge's deck and railing over it.
    b.fill(x, BASE - 10, x + w - 1, BASE - 4, STONE)
    b.line(x, BASE - 10, x + w - 1, BASE - 10, STONE_L)
    for px in range(x + 2, x + w - 1, 5):
        b.line(px, BASE - 16, px, BASE - 11, STONE_D)
    b.line(x, BASE - 16, x + w - 1, BASE - 16, STONE_L)
    cx = x + w // 2
    for dx in range(-20, 21):
        depth = int(14 * (1 - (dx / 21) ** 2))
        b.line(cx + dx, H - 1 - depth, cx + dx, H - 1, (40, 56, 66, 255))
        b.dot(cx + dx, H - 2 - depth, STONE_L)
    x, w = at['flowershop']
    top = house(b, lights, x, w, 40, (150, 196, 150, 255), (70, 110, 80, 255), [12, 74])
    b.box(x + 28, top + 8, x + 66, BASE - 1, (206, 232, 236, 255), (140, 170, 170, 255))  # the glasshouse
    for gx in range(x + 34, x + 66, 6):
        b.line(gx, top + 9, gx, BASE - 2, (160, 190, 190, 255))
    for i, c in enumerate([(230, 132, 160, 255), (255, 232, 150, 255), (240, 240, 240, 255), (220, 90, 70, 255), (180, 140, 220, 255)]):
        bx = x + 30 + i * 7
        b.fill(bx, BASE - 8, bx + 3, BASE - 3, LEAF)
        b.dot(bx + 1, BASE - 9, c)
        b.dot(bx + 2, BASE - 8, c)
    lights.fill(x + 29, top + 9, x + 65, BASE - 2, GLOW_S)
    x, w = at['tower']
    b.box(x + 6, 2, x + w - 7, BASE - 1, (186, 172, 150, 255), (130, 118, 100, 255))
    for i in range(6, BASE, 6):
        b.line(x + 7, i, x + w - 8, i, (164, 150, 128, 255))
    cx, cy = x + w // 2, 16
    for dy in range(-6, 7):
        half = int((36 - dy * dy) ** 0.5)
        b.line(cx - half, cy + dy, cx + half, cy + dy, (240, 232, 210, 255))
    b.line(cx, cy, cx, cy - 4, C['k'])
    b.line(cx, cy, cx + 3, cy + 1, C['k'])
    window(b, lights, cx - 3, 40, 7, 10)
    x, w = at['bookshop']
    top = house(b, lights, x, w, 44, (120, 86, 64, 255), (70, 52, 44, 255), [12, 66], chimney=30)
    ox, oy = x + 44, top + 10  # the round window
    for dy in range(-5, 6):
        half = int((25 - dy * dy) ** 0.5)
        b.line(ox - half, oy + dy, ox + half, oy + dy, WIN)
        lights.line(ox - half + 1, oy + dy, ox + half - 1, oy + dy, GLOW)
    for cx in (x + 30, x + 40, x + 50):  # crates of books
        b.box(cx, BASE - 8, cx + 8, BASE - 1, WOOD_L, WOOD_D)
        b.line(cx + 2, BASE - 9, cx + 6, BASE - 9, (90, 120, 170, 255))
    x, w = at['trees']
    tree(b, x + 18, BASE - 36, 12)
    tree(b, x + 46, BASE - 30, 10)
    x, w = at['dock']
    b.fill(x + 4, BASE - 2, x + w - 1, BASE + 1, WOOD)
    b.line(x + 4, BASE - 2, x + w - 1, BASE - 2, WOOD_L)
    for px in range(x + 6, x + w, 10):
        b.fill(px, BASE + 2, px + 1, H - 1, WOOD_D)
    b.fill(x + 10, BASE - 16, x + 11, BASE - 3, WOOD_D)  # a lamp post
    b.fill(x + 9, BASE - 19, x + 12, BASE - 16, (60, 60, 60, 255))
    lights.fill(x + 9, BASE - 18, x + 12, BASE - 17, GLOW)
    x, w = at['reedbed']
    for rx in range(x + 4, x + w, 7):
        h = 10 + (rx * 13) % 9
        b.line(rx, BASE - h, rx + 1, BASE - 1, LEAF_D)
        b.line(rx + 3, BASE - h + 3, rx + 2, BASE - 1, LEAF)
    tree(b, x + 90, BASE - 34, 12)
    return b.img, lights.img, {s: list(at[s]) for s in STOPS}


def boat(stroke):
    """The rowing boat going left, the old angler at the stern pulling the oars; `stroke` 0 oars forward, 1 back."""
    c = Canvas(56, 26)
    hull, hull_d, rim = (150, 98, 60, 255), (104, 66, 40, 255), (196, 150, 100, 255)
    for i, y in enumerate(range(17, 24)):
        c.line(4 + i, y, 51 - i // 2, y, hull if i < 4 else hull_d)
    c.line(2, 16, 53, 16, rim)
    c.line(1, 15, 3, 16, rim)
    # A lantern on a pole at the bow.
    c.line(6, 4, 6, 15, WOOD_D)
    c.line(6, 4, 9, 4, WOOD_D)
    c.box(8, 5, 11, 9, GLOW, (90, 60, 40, 255))
    # You, sitting in the middle, a scarf, looking at the bank.
    c.fill(22, 9, 27, 15, C['u'])
    c.fill(22, 9, 27, 10, C['L'])
    c.fill(23, 4, 26, 8, C['s'])
    c.fill(23, 3, 26, 4, C['M'])
    c.dot(23, 6, C['k'])
    # The angler at the stern: straw hat, green jacket, rowing.
    c.fill(38, 9, 44, 15, C['g'])
    c.fill(39, 5, 43, 8, C['s'])
    c.dot(40, 6, C['k'])
    c.line(37, 4, 45, 4, C['o'])
    c.fill(38, 2, 44, 3, C['o'])
    c.line(39, 3, 43, 3, C['L'])
    hands = (36, 11) if stroke == 0 else (42, 12)
    blade = (26, 23) if stroke == 0 else (50, 23)
    c.line(hands[0], hands[1], blade[0], blade[1] - 2, WOOD_L)
    c.fill(blade[0] - 1, blade[1] - 2, blade[0] + 1, blade[1], WOOD)
    c.dot(hands[0], hands[1], C['s'])
    return c.img


def reeds():
    c = Canvas(12, 22)
    for x, top, col in [(1, 8, LEAF_D), (3, 4, LEAF), (5, 2, LEAF_D), (7, 6, LEAF), (9, 9, LEAF_D), (10, 12, LEAF)]:
        c.line(x, 21, x + (1 if x > 5 else 0), top, col)
    for x, y in [(3, 3), (7, 5)]:
        c.fill(x, y - 3, x + 1, y, (120, 80, 50, 255))
    return c.img


def main():
    bank_img, lights_img, stops = bank()
    boats = [boat(0), boat(1)]
    reed = reeds()
    sheet = Image.new('RGBA', (BANK_W, H * 2 + 26), (0, 0, 0, 0))
    sheet.paste(bank_img, (0, 0))
    sheet.paste(lights_img, (0, H))
    frames = {'bank': [0, 0, BANK_W, H], 'lights': [0, H, BANK_W, H]}
    x = 0
    for i, img in enumerate(boats):
        sheet.paste(img, (x, H * 2))
        frames[f'rideboat-{i}'] = [x, H * 2, img.width, img.height]
        x += img.width
    sheet.paste(reed, (x, H * 2))
    frames['reeds'] = [x, H * 2, reed.width, reed.height]
    sheet.save(F.OUT / 'ride.png')
    (F.OUT / 'ride.json').write_text(json.dumps({'frames': frames, 'stops': stops}, indent=1) + '\n', encoding='utf-8')
    preview = Image.new('RGBA', (BANK_W, H * 2 + 26), (120, 150, 170, 255))
    preview.alpha_composite(sheet)
    preview.crop((0, 0, BANK_W, H)).resize((BANK_W * 2, H * 2), Image.NEAREST).save(F.ROOT / 'sim-out' / 'ride-preview.png')
    preview.crop((0, H * 2, 140, H * 2 + 26)).resize((140 * 6, 26 * 6), Image.NEAREST).save(F.ROOT / 'sim-out' / 'ride-boat.png')
    print('wrote', F.OUT / 'ride.png', BANK_W)


if __name__ == '__main__':
    main()
