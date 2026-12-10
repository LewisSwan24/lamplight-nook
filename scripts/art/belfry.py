"""Inside the old clock tower (plan-2.0.md J17), drawn by hand: three floors one above the other, as far mended as the
tower is outside (tower.py's six looks).

All by hand, nothing from the pack (plan-2.0.md Q-J7). The picture is as wide as the canvas and three canvases high:
  bell     at the top: the roof's underside, an arched opening with louvres on the left, the bell's yoke, and the back
           of the clock face on the right, a round window the hours show through
  works    in the middle: the iron frame of the clock's works, a round window on the right; the gears and the pendulum
           are their own frames, so the scene can turn them
  ground   at the bottom: the door on the right, a slit window, the stairs going up the left wall, a corner of crates
Each of the six looks is built on the one before:
  stopped   the roof holed, the louvres broken, the face grimed and cracked, the bell down on the floor, cobwebs, a
            stair tread gone, slates fallen by the door, the door boarded up
  scaffold  the boards off the door, scaffolding up the right-hand wall, the slates swept up, a tool box in the corner
  roof      new boards under the roof, the louvres mended, the tread put back, the cobwebs gone
  face      the scaffolding down, the face's glass cleaned, so the day shows through it
  hands     the works cleaned (the gears' and pendulum's brass frames), the weights hung, the bell up on its yoke, a bench
            and a brass plate where the crates were
  lit       a lamp by the door and one on the bell floor; a hatch open in the roof and a telescope on its tripod under
            it, by the bell (plan-2.0.md J46)
and `lights`, a string of bulbs along the roof, the yoke and round the face, laid over the lit look after dark.
The openings (roof holes, louvres, windows, the door) are left clear: the scene puts the sky behind them.

Writes, into assets/sprites/:
  belfry.png   the seven floors-high frames side by side, then a row of small frames: gears a, b and c in four turns
               each, brass and rusty; the pendulum, brass and rusty; the bell
  belfry.json  where each frame is, the looks in order, where the gears, the pendulum's pivot, the bell's pivot and the
               face's middle are, and what can be clicked where (`spots`), which app/renderer/game/belfry.ts reads
Run: py -3.12 scripts/art/belfry.py
"""
import json
import math
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'assets' / 'sprites'
W, FLOOR = 320, 180
H = FLOOR * 3
STAGES = ['stopped', 'scaffold', 'roof', 'face', 'hands', 'lit']
CLEAR = (0, 0, 0, 0)

STONE, STONE_D, STONE_L, MORTAR = (104, 98, 100, 255), (92, 86, 90, 255), (116, 110, 112, 255), (80, 74, 78, 255)
WOOD, WOOD_D, WOOD_L = (128, 90, 58, 255), (88, 60, 40, 255), (160, 120, 80, 255)
OLD, OLD_D = (98, 76, 58, 255), (70, 54, 42, 255)
NEW, NEW_D = (176, 138, 92, 255), (132, 98, 62, 255)
IRON, IRON_L = (52, 50, 58, 255), (84, 82, 92, 255)
BRASS, BRASS_D, BRASS_L = (198, 160, 72, 255), (140, 104, 44, 255), (232, 200, 120, 255)
RUST, RUST_D, RUST_L = (132, 80, 54, 255), (92, 56, 40, 255), (160, 102, 70, 255)
BRONZE, BRONZE_D, BRONZE_L = (168, 120, 56, 255), (116, 80, 38, 255), (212, 168, 96, 255)
GRIME, GRIME_D = (78, 74, 66, 255), (58, 54, 50, 255)
GLASS, GLASS_D = (232, 226, 204, 236), (176, 168, 150, 255)
WEB = (200, 200, 196, 150)
SLATE, SLATE_D = (84, 88, 100, 255), (62, 64, 74, 255)
BULB, GLOW = (255, 230, 150, 255), (255, 214, 120, 110)
LEAF, PETAL = (88, 140, 76, 255), (226, 120, 130, 255)

# Where things are, in the picture: each floor's top, and its floor boards.
TOP = {'bell': 0, 'works': FLOOR, 'ground': FLOOR * 2}
BOARDS = 8  # how thick each floor is, at the bottom of the floor above it
STAIR_X = (14, 104)  # the stairs go up the left wall between these
FACE = {'x': 232, 'y': 84, 'r': 30}
YOKE = {'x': 115, 'y': 32}
GEARS = [  # id, middle, radius, teeth, which way it turns
    {'id': 'a', 'x': 165, 'y': 246, 'r': 22, 'teeth': 16, 'dir': 1},
    {'id': 'b', 'x': 190, 'y': 266, 'r': 12, 'teeth': 10, 'dir': -1},
    {'id': 'c', 'x': 141, 'y': 228, 'r': 9, 'teeth': 8, 'dir': -1},
]
PIVOT = {'x': 165, 'y': 300}
DOOR = (262, TOP['ground'] + 92, 300, H - 9)
SPOTS = [
    {'id': 'stairs', 'x': 14, 'y': TOP['ground'] + 12, 'w': 90, 'h': 158},
    {'id': 'corner', 'x': 136, 'y': TOP['ground'] + 106, 'w': 104, 'h': 64},
    {'id': 'gears', 'x': 116, 'y': TOP['works'] + 20, 'w': 100, 'h': 98},
    {'id': 'pendulum', 'x': 150, 'y': PIVOT['y'], 'w': 30, 'h': 52},
    {'id': 'bell', 'x': 92, 'y': 26, 'w': 48, 'h': 146},
    {'id': 'face', 'x': FACE['x'] - 32, 'y': FACE['y'] - 32, 'w': 64, 'h': 64},
    {'id': 'window', 'x': 20, 'y': 42, 'w': 40, 'h': 88},
]
# The telescope on the bell floor, once the tower is lit (J46): where it can be clicked, and the hatch it looks up through.
SCOPE = {'x': 168, 'y': 102, 'w': 36, 'h': 70}
HATCH = (215, 2, 246, 18)


class Canvas:
    def __init__(self, w, h):
        self.img = Image.new('RGBA', (w, h), CLEAR)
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

    def disc(self, cx, cy, r, c):
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * 0.6:
                    self.dot(x, y, c)

    def ring(self, cx, cy, r, c):
        for i in range(r * 8):
            a = 2 * math.pi * i / (r * 8)
            self.dot(round(cx + math.cos(a) * r), round(cy + math.sin(a) * r), c)


def stone_wall(c):
    """Rough-cut blocks, sixteen by eight, each course half a block on from the one below."""
    for y in range(H):
        for x in range(W):
            row = y // 8
            col = (x + (8 if row % 2 else 0)) // 16
            if y % 8 == 7 or (x + (8 if row % 2 else 0)) % 16 == 15:
                c.dot(x, y, MORTAR)
            else:
                c.dot(x, y, (STONE, STONE_D, STONE_L)[(row * 7 + col * 13) % 3])


def arch(c, x0, y0, x1, y1, colour):
    """An opening with a round top, filled with `colour` (clear for the sky)."""
    r = (x1 - x0) // 2
    cx = x0 + r
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if y >= y0 + r or (x - cx) ** 2 + (y - (y0 + r)) ** 2 <= r * r:
                c.dot(x, y, colour)


def planks(c, x0, y0, x1, y1, wood, dark):
    c.fill(x0, y0, x1, y1, wood)
    c.line(x0, y0, x1, y0, dark)
    c.line(x0, y1, x1, y1, dark)
    for x in range(x0 + 11, x1, 23):
        c.line(x, y0, x, y1, dark)


def floors(c, stage):
    """The boards under the bell and under the works, with the stairwell left open on the left; stone flags below."""
    for name in ('bell', 'works'):
        y = TOP[name] + FLOOR - BOARDS
        planks(c, STAIR_X[1] - 40, y, W - 1, y + BOARDS - 1, WOOD, WOOD_D)
        c.fill(0, y, 2, y + BOARDS - 1, WOOD_D)
        c.line(STAIR_X[1] - 40, y + 2, W - 1, y + 2, WOOD_L)
    y = H - 8
    for x in range(0, W, 20):
        c.fill(x, y, x + 18, H - 1, SLATE if (x // 20) % 2 else STONE_L)
        c.line(x + 19, y, x + 19, H - 1, MORTAR)
    c.line(0, y, W - 1, y, MORTAR)


def stairs(c, stage):
    """Two flights up the left wall: from the ground floor to the works, and on to the bell."""
    flights = [(TOP['ground'] + FLOOR - 9, TOP['works'] + FLOOR - BOARDS, STAIR_X[1], STAIR_X[0]),
               (TOP['works'] + FLOOR - BOARDS - 1, TOP['bell'] + FLOOR - BOARDS, STAIR_X[0], STAIR_X[1])]
    for n, (y0, y1, x0, x1) in enumerate(flights):
        c.line(x0, y0, x1, y1, WOOD_D)
        c.line(x0, y0 - 5, x1, y1 - 5, WOOD_D)
        steps = (y0 - y1) // 8
        for i in range(steps):
            t = i / steps
            x, y = round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t)
            if n == 1 and i == steps // 2 and stage in ('stopped', 'scaffold'):
                continue  # the broken tread
            fresh = n == 1 and i == steps // 2
            c.fill(x - 9, y - 6, x + 9, y - 5, NEW if fresh else WOOD_L)
            c.fill(x - 9, y - 4, x + 9, y - 4, NEW_D if fresh else WOOD)
        # The handrail on its posts.
        c.line(x0, y0 - 22, x1, y1 - 22, WOOD)
        for i in range(0, steps, 3):
            t = i / steps
            x, y = round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t)
            c.line(x, y - 6, x, y - 22, WOOD_D)


def roof(c, stage):
    """The underside of the roof: rafters and boards, holed until it is mended."""
    old = stage in ('stopped', 'scaffold')
    planks(c, 0, 0, W - 1, 18, OLD if old else NEW, OLD_D if old else NEW_D)
    for x in range(8, W, 40):
        c.fill(x, 0, x + 5, 26, WOOD_D)
        c.line(x + 1, 0, x + 1, 26, WOOD)
    c.fill(0, 19, W - 1, 23, WOOD_D)
    c.line(0, 20, W - 1, 20, WOOD)
    if old:
        for x0, x1 in ((60, 82), (178, 214), (262, 274)):
            for x in range(x0, x1):
                depth = 4 + int(6 * math.sin((x - x0) / (x1 - x0) * math.pi))
                for y in range(2, 2 + depth):
                    c.dot(x, y, CLEAR)


def bell_floor(c, stage):
    roof(c, stage)
    # The arched opening on the left, with its louvres: broken until the roof is mended.
    arch(c, 20, 42, 58, 128, CLEAR)
    for i, y in enumerate(range(66, 128, 8)):
        if stage in ('stopped', 'scaffold') and i in (2, 5):
            c.line(22, y, 34, y + 4, OLD_D)  # hanging loose
            continue
        c.fill(20, y, 58, y + 2, OLD if stage in ('stopped', 'scaffold') else NEW)
        c.line(20, y + 2, 58, y + 2, OLD_D if stage in ('stopped', 'scaffold') else NEW_D)
    for x in (19, 59):
        c.line(x, 52, x, 128, WOOD_D)
    # The back of the clock face: a round window of glass, grimed and cracked until it is cleaned.
    clean = STAGES.index(stage) >= STAGES.index('face')
    c.disc(FACE['x'], FACE['y'], FACE['r'] + 3, IRON)
    c.disc(FACE['x'], FACE['y'], FACE['r'], GLASS if clean else GRIME)
    for h in range(12):
        a = h * math.pi / 6
        x, y = FACE['x'] + math.sin(-a) * (FACE['r'] - 4), FACE['y'] - math.cos(a) * (FACE['r'] - 4)
        c.fill(round(x) - (h % 3 == 0), round(y) - (h % 3 == 0), round(x), round(y), GLASS_D if clean else GRIME_D)
    c.ring(FACE['x'], FACE['y'], FACE['r'], IRON_L)
    if not clean:
        c.line(FACE['x'] - 18, FACE['y'] - 20, FACE['x'] + 4, FACE['y'] + 6, GRIME_D)
        c.line(FACE['x'] + 4, FACE['y'] + 6, FACE['x'] + 22, FACE['y'] + 12, GRIME_D)
    # The shaft from the works up to the hands.
    c.line(165, FLOOR - BOARDS, 165, FACE['y'] + 4, IRON)
    c.line(165, FACE['y'] + 4, FACE['x'] - FACE['r'] - 3, FACE['y'] + 4, IRON)
    c.line(166, FLOOR - BOARDS, 166, FACE['y'] + 5, IRON_L)
    # The bell's yoke on its two posts.
    c.fill(YOKE['x'] - 38, YOKE['y'] - 4, YOKE['x'] + 38, YOKE['y'] - 1, WOOD)
    c.line(YOKE['x'] - 38, YOKE['y'] - 1, YOKE['x'] + 38, YOKE['y'] - 1, WOOD_D)
    for x in (YOKE['x'] - 36, YOKE['x'] + 32):
        c.fill(x, YOKE['y'], x + 4, FLOOR - BOARDS - 1, WOOD)
        c.line(x + 4, YOKE['y'], x + 4, FLOOR - BOARDS - 1, WOOD_D)
    if STAGES.index(stage) < STAGES.index('hands'):
        paste(c, bell(), YOKE['x'] - 17, FLOOR - BOARDS - 32)  # down on the floor, waiting
    if stage == 'lit':
        lantern(c, 284, 140)
        telescope(c)


def telescope(c):
    """The hatch in the roof propped open, and the brass telescope on its tripod pointing up through it (J46)."""
    x0, y0, x1, y1 = HATCH
    c.fill(x0, y0, x1, y1, CLEAR)
    c.line(x0 - 1, y0, x0 - 1, y1 + 1, WOOD_D)
    c.line(x1 + 1, y0, x1 + 1, y1 + 1, WOOD_D)
    c.line(x0 - 1, y1 + 1, x1 + 1, y1 + 1, WOOD_D)
    # The lid, hinged on the left, hanging down open.
    c.fill(x0 - 6, y1 + 2, x0 - 2, y1 + 30, NEW)
    c.line(x0 - 2, y1 + 2, x0 - 2, y1 + 30, NEW_D)
    c.line(x0 - 6, y1 + 30, x0 - 2, y1 + 30, NEW_D)
    head = (186, 138)
    floor = FLOOR - BOARDS - 1
    for fx in (172, 187, 200):
        c.line(head[0], head[1], fx, floor, WOOD_D)
    c.line(head[0] + 1, head[1], 201, floor, WOOD)
    c.fill(head[0] - 2, head[1] - 1, head[0] + 2, head[1] + 2, IRON)
    # The tube, a little wider at the far end, aimed at the hatch.
    back, front = (182, 148), (196, 108)
    for off in (-1, 0, 1, 2):
        c.line(back[0] + off, back[1], front[0] + off, front[1], BRASS if off in (0, 1) else BRASS_D)
    c.line(back[0], back[1], front[0], front[1], BRASS_L)
    c.fill(front[0] - 2, front[1] - 3, front[0] + 3, front[1], BRASS_D)
    c.fill(back[0] - 1, back[1], back[0] + 2, back[1] + 3, IRON)


def works_floor(c, stage):
    top = TOP['works']
    # The iron frame of the works; the gears and pendulum are drawn by the scene.
    c.fill(116, top + 22, 214, top + 25, IRON)
    c.fill(116, top + 116, 214, top + 119, IRON)
    for x in (116, 211):
        c.fill(x, top + 22, x + 3, top + 119, IRON)
        c.line(x + 1, top + 22, x + 1, top + 119, IRON_L)
    c.line(116, top + 23, 214, top + 23, IRON_L)
    c.fill(PIVOT['x'] - 3, PIVOT['y'] - 3, PIVOT['x'] + 3, PIVOT['y'], IRON)
    # Legs down to the boards.
    for x in (120, 206):
        c.fill(x, top + 120, x + 3, top + FLOOR - BOARDS - 1, IRON)
    # A round window on the right.
    c.disc(280, top + 50, 12, WOOD_D)
    c.disc(280, top + 50, 10, CLEAR)
    c.line(270, top + 50, 290, top + 50, WOOD_D)
    c.line(280, top + 40, 280, top + 60, WOOD_D)
    # The weights' ropes go down through the boards once the works are going.
    if STAGES.index(stage) >= STAGES.index('hands'):
        for x in (226, 236):
            c.line(x, top + 30, x, top + FLOOR, (190, 170, 130, 255))
        c.fill(222, top + 26, 240, top + 29, IRON)
    else:
        weight(c, 228, top + FLOOR - BOARDS - 15)  # one weight lying on the boards
    if stage == 'lit':
        lantern(c, 254, top + 104)


def ground_floor(c, stage):
    top = TOP['ground']
    # The door: boarded up, then open to the street.
    x0, y0, x1, y1 = DOOR
    arch(c, x0 - 3, y0 - 3, x1 + 3, y1, WOOD_D)
    arch(c, x0, y0, x1, y1, CLEAR)
    if stage == 'stopped':
        for y in range(y0 + 10, y1, 14):
            c.fill(x0 - 4, y, x1 + 4, y + 8, OLD)
            c.line(x0 - 4, y + 8, x1 + 4, y + 8, OLD_D)
            c.dot(x0, y + 4, IRON)
            c.dot(x1, y + 4, IRON)
    # A slit window.
    c.fill(124, top + 30, 129, top + 66, CLEAR)
    c.line(123, top + 29, 130, top + 29, MORTAR)
    # Weights hang down to here, once the works are going.
    if STAGES.index(stage) >= STAGES.index('hands'):
        for x in (226, 236):
            c.line(x, top, x, top + 30, (190, 170, 130, 255))
            weight(c, x - 4, top + 30)
    corner(c, stage)
    if stage == 'stopped':
        for x, y in ((250, H - 12), (232, H - 11), (276, H - 13), (210, H - 11)):
            c.fill(x, y, x + 9, y + 2, SLATE)
            c.line(x, y + 2, x + 9, y + 2, SLATE_D)
    if stage == 'lit':
        lantern(c, x0 - 14, y0 + 20)
        pot(c, x0 - 22, H - 22)


def corner(c, stage):
    """The corner between the stairs and the door: crates, then a tool box too, then a bench and a brass plate."""
    top = TOP['ground']
    if STAGES.index(stage) < STAGES.index('hands'):
        for x, y, w, h in ((140, H - 40, 34, 31), (176, H - 30, 26, 21), (150, H - 58, 22, 18)):
            c.fill(x, y, x + w, y + h, OLD)
            for yy in (y, y + h):
                c.line(x, yy, x + w, yy, OLD_D)
            c.line(x, y, x + w, y + h, OLD_D)
            c.line(x, y, x, y + h, OLD_D)
            c.line(x + w, y, x + w, y + h, OLD_D)
        if stage != 'stopped':
            c.fill(206, H - 18, 236, H - 9, (150, 44, 40, 255))
            c.line(206, H - 18, 236, H - 18, (110, 30, 28, 255))
            c.fill(218, H - 22, 224, H - 19, IRON)
    else:
        c.fill(146, H - 26, 226, H - 22, WOOD_L)
        c.line(146, H - 22, 226, H - 22, WOOD_D)
        for x in (150, 220):
            c.fill(x, H - 21, x + 3, H - 9, WOOD_D)
        c.fill(170, top + 106, 202, top + 122, BRASS_D)
        c.fill(171, top + 107, 201, top + 121, BRASS)
        for y in (top + 111, top + 114, top + 117):
            c.line(176, y, 196, y, BRASS_D)


def scaffolding(c):
    """Poles and planks up the right-hand wall, from the ground floor to the bell, with a ladder between."""
    for x in (246, 304):
        c.fill(x, 30, x + 2, H - 9, NEW)
        c.line(x + 2, 30, x + 2, H - 9, NEW_D)
    for y in (TOP['bell'] + 120, TOP['works'] + 70, TOP['works'] + 140, TOP['ground'] + 60):
        c.fill(240, y, 312, y + 3, NEW)
        c.line(240, y + 3, 312, y + 3, NEW_D)
        c.line(246, y + 4, 258, y + 18, NEW_D)
    for x in (270, 282):
        c.line(x, TOP['works'] + 70, x, TOP['works'] + 140, WOOD_D)
    for y in range(TOP['works'] + 76, TOP['works'] + 140, 8):
        c.line(270, y, 282, y, WOOD_D)


def cobwebs(c):
    for x0, y0, sx, sy in ((0, 24, 1, 1), (W - 1, 24, -1, 1), (0, TOP['works'], 1, 1), (W - 1, TOP['works'], -1, 1), (0, TOP['ground'], 1, 1)):
        for r in (6, 11, 16):
            c.line(x0, y0 + r * sy, x0 + r * sx, y0, WEB)
        for a in (0.3, 0.8, 1.3):
            c.line(x0, y0, x0 + round(math.cos(a) * 16) * sx, y0 + round(math.sin(a) * 16) * sy, WEB)


def lantern(c, x, y):
    c.line(x + 3, y - 6, x + 3, y, IRON)
    c.fill(x, y, x + 6, y + 9, IRON)
    c.fill(x + 1, y + 2, x + 5, y + 7, BULB)


def pot(c, x, y):
    c.fill(x, y + 6, x + 10, y + 13, (176, 96, 62, 255))
    for dx, dy in ((2, 2), (5, 0), (8, 3)):
        c.line(x + 5, y + 6, x + dx, y + dy + 2, LEAF)
        c.dot(x + dx, y + dy, PETAL)
        c.dot(x + dx + 1, y + dy, PETAL)


def weight(c, x, y):
    c.fill(x, y, x + 8, y + 14, IRON)
    c.line(x + 1, y, x + 1, y + 14, IRON_L)


def paste(c, sprite, x, y):
    for sy in range(sprite.img.height):
        for sx in range(sprite.img.width):
            p = sprite.px[sx, sy]
            if p[3]:
                c.dot(x + sx, y + sy, p)


def look(stage):
    c = Canvas(W, H)
    stone_wall(c)
    floors(c, stage)
    stairs(c, stage)
    bell_floor(c, stage)
    works_floor(c, stage)
    ground_floor(c, stage)
    if stage in ('scaffold', 'roof'):
        scaffolding(c)
    if stage in ('stopped', 'scaffold'):
        cobwebs(c)
    return c


def lights():
    """The string of bulbs along the roof beam, the yoke and round the face, the face's glass lit, the lamps' glow."""
    c = Canvas(W, H)

    def bulb(x, y):
        c.disc(x, y, 3, GLOW)
        c.fill(x, y, x + 1, y + 1, BULB)
    for x in range(6, W, 14):
        bulb(x, 24 + (2 if (x // 14) % 2 else 0))
    for x in range(YOKE['x'] - 34, YOKE['x'] + 36, 10):
        bulb(x, YOKE['y'] + 1)
    c.disc(FACE['x'], FACE['y'], FACE['r'] - 1, (255, 236, 180, 90))  # the face's glass, lit from in here
    for h in range(12):
        a = h * math.pi / 6
        bulb(round(FACE['x'] + math.sin(a) * (FACE['r'] + 6)), round(FACE['y'] - math.cos(a) * (FACE['r'] + 6)))
    for x, y in ((287, 146), (257, TOP['works'] + 110), (DOOR[0] - 11, DOOR[1] + 26)):
        c.disc(x, y, 9, GLOW)
    return c


def gear(r, teeth, phase, rusty):
    """A gear `r` across its teeth, turned on by `phase` (a quarter of a tooth each), with a rim, four spokes and a hub."""
    body, dark, light = (RUST, RUST_D, RUST_L) if rusty else (BRASS, BRASS_D, BRASS_L)
    size = r * 2 + 1
    c = Canvas(size, size)
    pitch = 2 * math.pi / teeth
    turn = phase * pitch / 4
    depth = 3
    for y in range(size):
        for x in range(size):
            dx, dy = x - r, y - r
            d = math.hypot(dx, dy)
            a = (math.atan2(dy, dx) - turn) % (2 * math.pi)
            on_tooth = (a % pitch) < pitch / 2
            rim = r - depth
            if d > r + 0.3 or (d > rim + 0.3 and not on_tooth):
                continue
            spoke = any(abs(((a - k * math.pi / 2 + math.pi) % (2 * math.pi)) - math.pi) * d < 1.4 for k in range(4))
            if d <= 2.6:
                c.dot(x, y, dark)
            elif d >= rim - 2 or spoke:
                c.dot(x, y, light if dx + dy < -r * 0.4 else body)
    # Outline whatever is next to nothing.
    edge = [(x, y) for y in range(size) for x in range(size) if c.px[x, y][3] and any(
        not (0 <= x + ox < size and 0 <= y + oy < size) or not c.px[x + ox, y + oy][3] for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in edge:
        c.dot(x, y, dark)
    c.dot(r, r, light)
    return c


def pendulum(rusty):
    """The rod and the bob, hung from the middle of its top edge."""
    body, dark, light = (RUST, RUST_D, RUST_L) if rusty else (BRASS, BRASS_D, BRASS_L)
    c = Canvas(15, 52)
    c.line(7, 0, 7, 40, dark)
    c.disc(7, 44, 6, body)
    c.ring(7, 44, 6, dark)
    c.fill(5, 41, 6, 42, light)
    return c


def bell():
    """The bell, 34 wide, hung by its crown from the middle of its top edge."""
    c = Canvas(35, 32)
    c.fill(14, 0, 20, 4, BRONZE_D)
    c.fill(16, 1, 18, 3, CLEAR)
    for y in range(5, 30):
        t = (y - 5) / 24
        half = round(7 + 3 * t + 7 * t ** 3)
        c.fill(17 - half, y, 17 + half, y, BRONZE)
        c.dot(17 - half, y, BRONZE_D)
        c.dot(17 + half, y, BRONZE_D)
        if 8 < y < 26:
            c.dot(17 - half + 3, y, BRONZE_L)
    c.fill(0, 29, 34, 31, BRONZE_D)
    c.line(4, 20, 30, 20, BRONZE_D)
    c.disc(17, 30, 2, IRON)
    return c


def main():
    looks = [look(s) for s in STAGES] + [lights()]
    small = []
    for g in GEARS:
        for rusty in (False, True):
            for phase in range(4):
                small.append((f"gear-{g['id']}{'-rust' if rusty else ''}-{phase}", gear(g['r'], g['teeth'], phase, rusty)))
    small += [('pendulum', pendulum(False)), ('pendulum-rust', pendulum(True)), ('bell', bell())]
    row_h = max(s.img.height for _, s in small)
    sheet_w = max(W * len(looks), sum(s.img.width + 2 for _, s in small))
    sheet = Image.new('RGBA', (sheet_w, H + row_h), CLEAR)
    frames = {}
    for i, (name, c) in enumerate(zip(STAGES + ['lights'], looks)):
        sheet.paste(c.img, (i * W, 0))
        frames[name] = [i * W, 0, W, H]
    x = 0
    for name, s in small:
        sheet.paste(s.img, (x, H))
        frames[name] = [x, H, s.img.width, s.img.height]
        x += s.img.width + 2
    sheet.save(OUT / 'belfry.png')
    data = {
        'width': W, 'height': H, 'floor': FLOOR, 'stages': STAGES, 'frames': frames,
        'gears': [{k: g[k] for k in ('id', 'x', 'y', 'dir')} for g in GEARS],
        'pivot': PIVOT, 'yoke': YOKE, 'face': FACE, 'spots': SPOTS, 'scope': SCOPE,
    }
    (OUT / 'belfry.json').write_text(json.dumps(data, indent=1) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
