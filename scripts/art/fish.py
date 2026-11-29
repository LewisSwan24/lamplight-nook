"""Fishing off the dock (plan-2.0.md J31), drawn by hand: eight fish and the float.

  fish-<id>   22x12, a fish side on, head to the left: crucian, bleak, carp, loach, catfish, perch, mandarin fish and
              the golden carp, each with its own shape, colour and markings
  float-idle, float-nibble, float-bite
              9x14, the red-and-white float in the water: sitting up, dipped a little with a ring round it, and pulled
              under with only its tip showing and the water rings spreading

Writes assets/sprites/fish.png (one row) and fish.json (where each is on it).
Run: py -3.12 scripts/art/fish.py
"""
import json

from PIL import Image

import flowers as F

FW, FH = 22, 12
EYE, EYE_HI = (30, 28, 36, 255), (250, 250, 250, 255)
RED, WHITE, STICK = (214, 64, 52, 255), (244, 240, 232, 255), (110, 80, 50, 255)
RING, RING_D = (196, 222, 236, 255), (150, 186, 206, 255)


def shade(c, by):
    return (max(0, min(255, int(c[0] * by))), max(0, min(255, int(c[1] * by))), max(0, min(255, int(c[2] * by))), 255)


class Canvas:
    def __init__(self, w, h):
        self.img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.px = self.img.load()

    def dot(self, x, y, c):
        if 0 <= x < self.img.width and 0 <= y < self.img.height:
            self.px[x, y] = c

    def line(self, x0, y0, x1, y1, c):
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(steps + 1):
            self.dot(round(x0 + (x1 - x0) * i / steps), round(y0 + (y1 - y0) * i / steps), c)


def fish(body, belly, fin, length=16, height=6, mark=None, whiskers=False, spiny=False):
    """A fish facing left: an oval body `length` x `height` centred in the frame, a forked tail, fins, an eye."""
    c = Canvas(FW, FH)
    cx, cy = 2 + length / 2, FH / 2
    left = 2
    for x in range(left, left + length):
        t = (x - cx) / (length / 2)
        half = (height / 2) * max(0.0, 1 - t * t) ** 0.5
        top, bottom = round(cy - half), round(cy + half) - 1
        for y in range(top, bottom + 1):
            c.dot(x, y, belly if y > cy + 0.5 else body)
        c.dot(x, top, shade(body, 0.75))
        c.dot(x, bottom, shade(belly, 0.8))
    tx = left + length - 1
    for i in range(4):  # the tail, forked
        c.dot(tx + i, round(cy) - 1 - i, fin)
        c.dot(tx + i, round(cy) + i, fin)
        c.dot(tx + i, round(cy) - 1, fin if i < 2 else (0, 0, 0, 0))
    dx = round(cx) - 1  # the back fin
    if spiny:
        for i in range(0, 6, 2):
            c.dot(dx - 2 + i, round(cy - height / 2) - 2, fin)
            c.dot(dx - 2 + i, round(cy - height / 2) - 1, fin)
            c.dot(dx - 1 + i, round(cy - height / 2) - 1, fin)
    else:
        c.line(dx - 2, round(cy - height / 2) - 1, dx + 2, round(cy - height / 2) - 1, fin)
        c.dot(dx - 1, round(cy - height / 2) - 2, fin)
    c.dot(dx, round(cy + height / 2), fin)  # the belly fin
    c.dot(dx + 1, round(cy + height / 2), fin)
    c.dot(left + 4, round(cy), shade(body, 0.6))  # the gill
    c.dot(left + 4, round(cy) + 1, shade(body, 0.6))
    c.dot(left + 2, round(cy) - 1, EYE)
    c.dot(left + 2, round(cy) - 2, EYE_HI)
    if whiskers:
        c.line(left, round(cy) + 1, left - 2, round(cy) + 3, shade(body, 0.5))
        c.line(left + 1, round(cy) + 1, left, round(cy) + 4, shade(body, 0.5))
    if mark == 'bars':
        for x in range(left + 6, left + length - 2, 3):
            c.line(x, round(cy - height / 2) + 1, x, round(cy), shade(body, 0.6))
    elif mark == 'spots':
        for i, x in enumerate(range(left + 5, left + length - 2, 2)):
            c.dot(x, round(cy) - 1 + (i % 2), shade(body, 0.6))
    elif mark == 'blotches':
        for x, y in [(left + 6, -1), (left + 9, 0), (left + 12, -1), (left + 8, 1)]:
            c.dot(x, round(cy) + y, shade(body, 0.5))
            c.dot(x + 1, round(cy) + y, shade(body, 0.5))
    elif mark == 'scales':
        for x in range(left + 6, left + length - 2, 2):
            for y in range(round(cy - height / 2) + 1, round(cy + height / 2) - 1, 2):
                c.dot(x + (y % 2), y, shade(body, 1.18))
    return c.img


FISH = {
    'crucian': fish((150, 164, 140, 255), (214, 220, 204, 255), (128, 140, 118, 255), 15, 7, 'scales'),
    'bleak': fish((176, 190, 202, 255), (232, 238, 242, 255), (150, 164, 178, 255), 17, 4),
    'carp': fish((176, 134, 72, 255), (226, 196, 140, 255), (170, 96, 60, 255), 17, 7, 'scales', whiskers=True),
    'loach': fish((136, 106, 64, 255), (196, 170, 120, 255), (120, 92, 56, 255), 18, 3, 'spots', whiskers=True),
    'catfish': fish((86, 86, 94, 255), (150, 148, 150, 255), (70, 70, 78, 255), 17, 6, whiskers=True),
    'perch': fish((116, 148, 84, 255), (216, 214, 170, 255), (222, 110, 62, 255), 15, 7, 'bars', spiny=True),
    'mandarin': fish((176, 150, 84, 255), (226, 210, 160, 255), (120, 96, 56, 255), 16, 7, 'blotches', spiny=True),
    'goldcarp': fish((242, 172, 48, 255), (252, 220, 120, 255), (222, 72, 52, 255), 17, 7, 'scales', whiskers=True),
}


def float_(state):
    """The float: a red top, a white band, the stick under it; `state` idle, nibble or bite."""
    c = Canvas(9, 14)
    water = 9
    sink = {'idle': 0, 'nibble': 1, 'bite': 4}[state]
    top = 1 + sink
    for y, col in [(top, RED), (top + 1, RED), (top + 2, RED), (top + 3, WHITE), (top + 4, WHITE)]:
        if y < water:
            c.line(3, y, 5, y, col)
    for y in range(top + 5, water):
        c.dot(4, y, STICK)
    c.dot(4, top - 1, RED)  # the tip, always above the water
    c.line(1, water, 7, water, RING)
    if state != 'idle':
        c.dot(0, water, RING_D)
        c.dot(8, water, RING_D)
    if state == 'bite':
        for x in range(0, 9, 2):
            c.dot(x, water + 2, RING_D)
        c.line(1, water + 1, 7, water + 1, RING)
    return c.img


def main():
    parts = [(f'fish-{k}', v) for k, v in FISH.items()] + [(f'float-{s}', float_(s)) for s in ('idle', 'nibble', 'bite')]
    width = sum(img.width for _, img in parts)
    sheet = Image.new('RGBA', (width, max(img.height for _, img in parts)), (0, 0, 0, 0))
    frames = {}
    x = 0
    for name, img in parts:
        sheet.paste(img, (x, 0))
        frames[name] = [x, 0, img.width, img.height]
        x += img.width
    sheet.save(F.OUT / 'fish.png')
    (F.OUT / 'fish.json').write_text(json.dumps({'frames': frames}, indent=1) + '\n', encoding='utf-8')
    preview = Image.new('RGBA', sheet.size, (120, 160, 186, 255))
    preview.alpha_composite(sheet)
    preview.resize((sheet.width * 6, sheet.height * 6), Image.NEAREST).save(F.ROOT / 'sim-out' / 'fish-preview.png')
    print('wrote', F.OUT / 'fish.png')


if __name__ == '__main__':
    main()
