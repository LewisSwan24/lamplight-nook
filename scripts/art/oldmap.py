"""Uncle Page's old map of the town (plan-2.0.md J29), drawn by hand: the town when the clock on the tower still ran.

  map   96x72, four by three pieces of 24 (MAP_PIECE in app/shared/oldmap.ts): yellowed paper and brown ink. The first
        street's seven houses along their road at the top left, the canal down to the river, and on the river's near
        bank the ferry shed, the clock tower with its hands and the clockmaker's. No bridge yet: a ferry crosses, its way
        dotted over the water. Fields and trees on the far bank, a compass rose in the corner.
  wall  28x22, the same map small in a wooden frame, as it hangs on the bookshop's wall once it is put together.

Writes assets/sprites/oldmap.png (one row) and oldmap.json (where each is on it).
Run: py -3.12 scripts/art/oldmap.py
"""
import json
import random

from PIL import Image

import flowers as F

W, H = 96, 72
PAPER, PAPER_D, PAPER_L = (226, 204, 154, 255), (204, 176, 122, 255), (238, 222, 182, 255)
EDGE = (168, 132, 86, 255)
INK, INK_L = (92, 62, 40, 255), (138, 104, 70, 255)
ROOF = (168, 94, 66, 255)
WATER, WATER_D = (150, 172, 152, 255), (104, 126, 110, 255)
TREE, TREE_D = (120, 134, 78, 255), (88, 100, 56, 255)
WOOD, WOOD_D, WOOD_L = (122, 80, 46, 255), (82, 52, 30, 255), (164, 116, 72, 255)


class Map:
    def __init__(self):
        self.img = Image.new('RGBA', (W, H), PAPER)
        self.px = self.img.load()

    def dot(self, x, y, c):
        if 0 <= x < W and 0 <= y < H:
            self.px[x, y] = c

    def fill(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.dot(x, y, c)

    def hline(self, x0, x1, y, c, every=1):
        for x in range(x0, x1 + 1, every):
            self.dot(x, y, c)

    def vline(self, x, y0, y1, c, every=1):
        for y in range(y0, y1 + 1, every):
            self.dot(x, y, c)


def paper(m, rnd):
    # Mottled, darker toward the edges, with a stain or two and a worn border.
    for y in range(H):
        for x in range(W):
            edge = min(x, y, W - 1 - x, H - 1 - y)
            r = rnd.random()
            if edge < 2 or (edge < 4 and r < 0.35):
                m.dot(x, y, PAPER_D)
            elif r < 0.05:
                m.dot(x, y, PAPER_D)
            elif r < 0.09:
                m.dot(x, y, PAPER_L)
    for cx, cy, rad in [(30, 60, 5), (84, 8, 4)]:
        for y in range(cy - rad, cy + rad + 1):
            for x in range(cx - rad, cx + rad + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= rad * rad and rnd.random() < 0.6:
                    m.dot(x, y, PAPER_D)
    for x in range(W):
        m.dot(x, 0, EDGE)
        m.dot(x, H - 1, EDGE)
    for y in range(H):
        m.dot(0, y, EDGE)
        m.dot(W - 1, y, EDGE)
    for x, y in [(0, 0), (1, 0), (0, 1), (W - 1, 0), (W - 2, 0), (W - 1, H - 1), (0, H - 1), (0, H - 2)]:
        m.dot(x, y, (0, 0, 0, 0))


def house(m, x, y, w=7):
    # A roof over a box with a door.
    for i in range(4):
        m.hline(x + 3 - i, x + 3 + i, y + i, ROOF)
    m.hline(x, x + w - 1, y + 3, INK)
    m.fill(x + 1, y + 4, x + w - 2, y + 8, PAPER_L)
    m.vline(x, y + 4, y + 8, INK)
    m.vline(x + w - 1, y + 4, y + 8, INK)
    m.hline(x, x + w - 1, y + 9, INK)
    m.vline(x + 3, y + 7, y + 8, INK)


def tree(m, x, y):
    m.hline(x - 1, x + 1, y - 1, TREE)
    m.hline(x - 2, x + 2, y, TREE)
    m.hline(x - 1, x + 1, y + 1, TREE_D)
    m.dot(x, y + 2, INK_L)


def river(m):
    for x in range(1, W - 1):
        top = 46 + (1 if (x // 7) % 2 else 0)
        bottom = 55 - (1 if (x // 9) % 2 else 0)
        for y in range(top, bottom + 1):
            m.dot(x, y, WATER)
        m.dot(x, top - 1, INK)
        m.dot(x, bottom + 1, INK)
    for x, y in [(8, 49), (22, 52), (36, 48), (60, 53), (72, 49), (88, 52)]:
        m.hline(x, x + 2, y, WATER_D)
        m.dot(x + 3, y - 1, WATER_D)


def town(m):
    # The first street: seven houses along their road.
    for i in range(7):
        house(m, 4 + i * 8, 11)
    m.hline(3, 60, 22, INK)
    m.hline(3, 60, 25, INK)
    m.hline(4, 59, 23, INK_L, every=4)
    # The canal, from the hills down to the river.
    for y in range(3, 46):
        m.dot(62, y, INK)
        m.dot(66, y, INK)
        m.hline(63, 65, y, WATER)
    m.vline(64, 6, 44, WATER_D, every=6)
    # The road on round the canal's head and down to the river street.
    m.hline(60, 61, 22, INK)
    m.hline(60, 61, 25, INK)
    m.hline(67, 94, 42, INK)
    # On the near bank: the ferry shed, the clock tower, the clockmaker's.
    house(m, 68, 32)
    tower(m, 79, 13)
    house(m, 87, 32)


def tower(m, x, y):
    # A tall square tower with a pointed cap, its clock face and hands at ten to two.
    for i in range(3):
        m.hline(x + 3 - i, x + 3 + i, y + i, ROOF)
    m.hline(x, x + 6, y + 3, INK)
    m.fill(x + 1, y + 4, x + 5, y + 28, PAPER_L)
    m.vline(x, y + 4, y + 28, INK)
    m.vline(x + 6, y + 4, y + 28, INK)
    m.hline(x, x + 6, y + 29, INK)
    cx, cy = x + 3, y + 8
    for d in (-1, 0, 1):
        for dx, dy in [(-2, d), (2, d), (d, -2), (d, 2)]:
            m.dot(cx + dx, cy + dy, INK)
    for dx, dy in [(0, 0), (0, -1), (1, 0)]:
        m.dot(cx + dx, cy + dy, INK)
    m.fill(x + 2, y + 24, x + 4, y + 28, INK_L)
    for yy in (y + 15, y + 19):
        m.dot(x + 3, yy, INK)


def ferry(m):
    # The boat midstream and its way across, dotted.
    m.vline(44, 44, 58, INK_L, every=2)
    m.hline(41, 47, 51, WOOD)
    m.hline(42, 46, 52, WOOD_D)
    m.vline(44, 47, 50, INK)
    m.dot(45, 48, INK)


def far_bank(m):
    for x in (20, 54, 62, 70, 78, 86):
        tree(m, x, 61 + (x // 8) % 2 * 3)
    for y in (62, 65, 68):
        m.hline(30, 40, y, INK_L, every=2)
    m.hline(44, 44, 60, INK_L)
    for x, y in [(8, 4), (16, 6), (24, 3), (34, 5), (46, 4), (54, 6), (72, 5), (86, 4), (90, 20), (74, 20)]:
        tree(m, x, y)


def compass(m, x, y):
    # A compass rose: N up, in ink.
    m.vline(x, y - 3, y + 3, INK)
    m.hline(x - 3, x + 3, y, INK)
    m.dot(x - 1, y - 2, INK)
    m.dot(x + 1, y - 2, INK)
    for sx, sy in [(1, 1), (-1, 1), (1, -1), (-1, -1)]:
        m.dot(x + sx, y + sy, INK_L)
    # N above it.
    m.vline(x - 2, y - 9, y - 5, INK)
    m.vline(x + 1, y - 9, y - 5, INK)
    m.dot(x - 1, y - 8, INK)
    m.dot(x, y - 7, INK)


def framed(full):
    small = full.resize((24, 18), Image.BOX)
    wall = Image.new('RGBA', (28, 22), WOOD)
    px = wall.load()
    for x in range(28):
        px[x, 0] = WOOD_L
        px[x, 21] = WOOD_D
    for y in range(22):
        px[0, y] = WOOD_L
        px[27, y] = WOOD_D
    wall.paste(small, (2, 2))
    return wall


def main():
    m = Map()
    rnd = random.Random(29)
    paper(m, rnd)
    river(m)
    town(m)
    ferry(m)
    far_bank(m)
    compass(m, 9, 66)
    full = m.img
    wall = framed(full)
    sheet = Image.new('RGBA', (W + wall.width, H), (0, 0, 0, 0))
    sheet.paste(full, (0, 0))
    sheet.paste(wall, (W, 0))
    frames = {'map': [0, 0, W, H], 'wall': [W, 0, wall.width, wall.height]}
    sheet.save(F.OUT / 'oldmap.png')
    (F.OUT / 'oldmap.json').write_text(json.dumps({'frames': frames}, indent=1) + '\n', encoding='utf-8')
    big = sheet.resize((sheet.width * 6, sheet.height * 6), Image.NEAREST)
    big.save(F.ROOT / 'sim-out' / 'oldmap-preview.png')
    print('wrote', F.OUT / 'oldmap.png')


if __name__ == '__main__':
    main()
