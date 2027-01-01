"""Small things drawn into the finished rooms for the tools that live there (app/shared/places.ts, docs/clinic.md).

All drawn here by hand, over the rooms' own pictures: opaque and always in the same place, so running it again changes
nothing. The bakery has a recipe book propped on the bread shelf, the week's menu on the wall, and beside it the
shopping basket with its list. Every other shop has two small things against the wall behind
the counter, and most have a few more under the windows.
Run: py -3.12 scripts/art/places.py
"""
import json

from clinic import GREEN, GREEN_D, GREEN_L, INK, LINE, OUT, PAPER, RED, SHEET, STEEL, STEEL_D, WHITE, WOOD, WOOD_D, WOOD_L, Pen, finished, load

YELLOW, BLUE, SKY = (236, 190, 84, 255), (72, 104, 160, 255), (150, 200, 226, 255)


def cookbook():
    p = Pen(13, 11)
    p.box(0, 1, 6, 8, PAPER)
    p.box(6, 1, 12, 8, PAPER)
    p.fill(1, 9, 11, 9, RED)
    p.fill(2, 3, 4, 4, (220, 150, 80, 255))
    for y in (3, 5):
        p.fill(8, y, 10, y, LINE)
    p.fill(2, 6, 4, 6, LINE)
    p.fill(5, 10, 7, 10, WOOD_D)
    return p.img


def menu():
    """Seven lines under a wooden bar, one for each day."""
    p = Pen(22, 20)
    p.box(0, 0, 21, 2, WOOD)
    p.box(1, 2, 20, 19, PAPER)
    for i in range(7):
        y = 4 + i * 2
        p.dots(RED if i > 4 else GREEN, (3, y))
        p.fill(5, y, 18 - (i * 3) % 6, y, LINE)
    return p.img


def basket():
    """A shopping basket on its hook, the list sticking out of it."""
    p = Pen(15, 19)
    p.dots(INK, (7, 0), (8, 0))
    p.box(4, 2, 11, 12, PAPER)
    for y in (4, 6, 8):
        p.dots(GREEN, (5, y))
        p.fill(7, y, 9, y, LINE)
    p.box(0, 10, 14, 18, WOOD_L)
    for y in (12, 14, 16):
        for x in range(1 + (y // 2) % 2, 14, 2):
            p.dots(WOOD, (x, y))
    p.dots(WOOD_D, (1, 9), (1, 8), (2, 7), (2, 6), (3, 5), (3, 4), (4, 1), (5, 1), (13, 9), (13, 8), (12, 7), (12, 6), (12, 5), (12, 4), (11, 1), (10, 1))
    return p.img


# Each of these is 22 by 18 and stands against the wall: the lowest row is the floor's edge.
def legs(p, x0, x1, top):
    p.fill(x0, top, x0 + 1, 17, WOOD_D)
    p.fill(x1 - 1, top, x1, 17, WOOD_D)


def drawers(p, rows, top=4, colour=WOOD, knob=YELLOW):
    p.box(1, top, 20, 17, colour)
    step = (17 - top) // rows
    for i in range(rows):
        y = top + i * step
        p.fill(1, y, 20, y, INK)
        p.fill(9, y + step // 2 + 1, 12, y + step // 2 + 1, knob)


def reading_list():
    """A lectern with a list of books, a ribbon hanging from it."""
    p = Pen(22, 18)
    p.fill(10, 11, 11, 17, WOOD_D)
    p.fill(6, 17, 15, 17, WOOD_D)
    p.box(2, 0, 19, 11, WOOD)
    p.box(4, 1, 17, 9, PAPER)
    for i, c in enumerate((RED, BLUE, GREEN)):
        p.fill(6, 3 + i * 2, 7, 3 + i * 2, c)
        p.fill(9, 3 + i * 2, 15 - i, 3 + i * 2, LINE)
    p.fill(14, 9, 14, 14, RED)
    return p.img


def paper_trays():
    """Three trays of paper one above another, a pen in a cup on top."""
    p = Pen(22, 18)
    for y in (4, 9, 14):
        p.fill(4, y - 1, 17, y, PAPER)
        p.fill(4, y, 14, y, LINE)
        p.box(1, y + 1, 20, y + 3, WOOD_L)
    p.fill(1, 3, 1, 17, WOOD_D)
    p.fill(20, 3, 20, 17, WOOD_D)
    p.box(3, 0, 6, 3, BLUE)
    p.dots(YELLOW, (4, 0), (5, 0))
    return p.img


def plan_drawers():
    """A flat file for pictures: shallow drawers, one open, a picture on top."""
    p = Pen(22, 18)
    drawers(p, 4, 6, WOOD_L)
    p.box(5, 0, 16, 6, WHITE)
    p.fill(6, 1, 15, 3, SKY)
    p.fill(6, 4, 15, 5, GREEN)
    p.dots(YELLOW, (13, 1), (14, 1), (13, 2), (14, 2))
    p.fill(3, 13, 18, 13, PAPER)
    return p.img


def projector():
    """A film projector on a stand."""
    p = Pen(22, 18)
    p.box(2, 0, 8, 6, STEEL)
    p.box(11, 0, 17, 6, STEEL)
    p.dots(INK, (5, 3), (14, 3), (4, 3), (6, 3), (13, 3), (15, 3), (5, 2), (5, 4), (14, 2), (14, 4))
    p.box(4, 6, 16, 12, STEEL_D)
    p.box(16, 8, 19, 10, SKY)
    p.dots(YELLOW, (20, 9), (21, 9))
    p.fill(6, 9, 8, 9, RED)
    legs(p, 5, 15, 13)
    return p.img


def photo_rack():
    """A turning rack with small photographs."""
    p = Pen(22, 18)
    p.fill(10, 0, 11, 17, STEEL_D)
    p.fill(6, 17, 15, 17, STEEL_D)
    for i, (x, y) in enumerate(((1, 1), (13, 1), (1, 9), (13, 9))):
        p.box(x, y, x + 7, y + 6, WHITE)
        p.fill(x + 2, y + 2, x + 5, y + 4, (SKY, YELLOW, GREEN_L, RED)[i])
        p.fill(x + 2, y + 4, x + 5, y + 4, (GREEN, WOOD, GREEN_D, WOOD_D)[i])
    return p.img


def sample_trays():
    """Pigeonholes with a kind of paper in each."""
    p = Pen(22, 18)
    p.box(0, 0, 21, 17, WOOD)
    for i, c in enumerate((PAPER, GREEN_L, SKY, YELLOW, WHITE, (236, 180, 170, 255))):
        x, y = 2 + (i % 3) * 6, 2 + (i // 3) * 8
        p.fill(x, y, x + 5, y + 6, WOOD_D)
        p.fill(x, y + 3, x + 4, y + 6, c)
        p.fill(x, y + 5, x + 4, y + 5, LINE)
    return p.img


def card_index():
    """A box of address cards with coloured tabs, on a small stand."""
    p = Pen(22, 18)
    for i, c in enumerate((RED, YELLOW, GREEN, BLUE)):
        p.fill(3 + i * 4, i % 2, 6 + i * 4, 2, c)
    p.fill(2, 2, 19, 5, PAPER)
    p.fill(3, 4, 18, 4, LINE)
    p.box(1, 5, 20, 11, GREEN_D)
    p.box(7, 7, 14, 9, PAPER)
    legs(p, 3, 18, 12)
    return p.img


def letter_rack():
    """Two rows of letters waiting to go."""
    p = Pen(22, 18)
    for y in (1, 9):
        for i in range(3):
            p.box(2 + i * 6, y, 8 + i * 6, y + 5, (WHITE, PAPER, SKY)[(i + y) % 3])
            p.dots(RED, (7 + i * 6, y + 1))
        p.box(0, y + 4, 21, y + 8, WOOD_L)
    return p.img


def file_box():
    """A steel cabinet with labelled drawers, a box of odds and ends on it."""
    p = Pen(22, 18)
    p.box(5, 0, 16, 5, WOOD_L)
    p.dots(YELLOW, (7, 1), (8, 1))
    p.fill(10, 1, 13, 1, STEEL)
    drawers(p, 3, 5, STEEL, PAPER)
    return p.img


def graph_board():
    """A board on legs with a table and the chart drawn from it."""
    p = Pen(22, 18)
    legs(p, 3, 18, 12)
    p.box(0, 0, 21, 12, WHITE)
    for y in (3, 6, 9):
        p.fill(2, y, 8, y, LINE)
    p.fill(5, 2, 5, 10, LINE)
    for x, h, c in ((11, 3, BLUE), (14, 5, GREEN), (17, 7, RED)):
        p.fill(x, 11 - h, x + 1, 10, c)
    return p.img


def day_book():
    """A diary open on a small table, a pressed flower between the pages."""
    p = Pen(22, 18)
    p.box(2, 2, 11, 9, PAPER)
    p.box(11, 2, 20, 9, PAPER)
    for y in (4, 6):
        p.fill(4, y, 9, y, LINE)
    p.dots(RED, (15, 4), (16, 3), (17, 4), (16, 5))
    p.dots(YELLOW, (16, 4))
    p.fill(16, 6, 16, 7, GREEN)
    p.box(0, 10, 21, 12, WOOD)
    legs(p, 2, 19, 13)
    return p.img


def seed_chart():
    """Seven little pots on a rack, some of them up: one for each day."""
    p = Pen(22, 18)
    p.fill(1, 1, 1, 17, WOOD_D)
    p.fill(20, 1, 20, 17, WOOD_D)
    for row, n in ((0, 4), (1, 3)):
        y = 5 + row * 9
        for i in range(n):
            x = 3 + i * 4 + row * 2
            p.fill(x, y, x + 2, y + 1, (190, 96, 66, 255))
            if (i + row) % 3 != 2:
                p.dots(GREEN, (x + 1, y - 1), (x + 1, y - 2), (x, y - 3), (x + 2, y - 3))
                p.dots(YELLOW if i % 2 else RED, (x + 1, y - 4))
        p.box(0, y + 2, 21, y + 3, WOOD_L)
    return p.img


def typewriter():
    """A typewriter on a small table, a page half written in it."""
    p = Pen(22, 18)
    p.box(6, 0, 15, 5, PAPER)
    p.fill(8, 2, 13, 2, LINE)
    p.fill(8, 4, 11, 4, LINE)
    p.box(3, 5, 18, 7, STEEL_D)
    p.box(4, 7, 17, 11, BLUE)
    for x in range(6, 16, 2):
        p.dots(WHITE, (x, 9))
    p.box(0, 11, 21, 13, WOOD)
    legs(p, 2, 19, 14)
    return p.img


def two_pages():
    """Two pages side by side on a sloping desk, the line that differs marked on both."""
    p = Pen(22, 18)
    p.box(0, 0, 21, 12, WOOD)
    for x in (2, 12):
        p.fill(x, 2, x + 7, 10, PAPER)
        p.fill(x + 1, 3, x + 6, 3, LINE)
        p.fill(x + 1, 5, x + 6, 5, LINE)
        p.fill(x + 1, 9, x + 4, 9, LINE)
    p.fill(3, 7, 8, 7, RED)
    p.fill(13, 7, 18, 7, GREEN)
    legs(p, 3, 18, 13)
    return p.img


def copy_stand():
    """A lamp and a glass over a photographed page, the copy in ink beside it."""
    p = Pen(22, 18)
    p.fill(2, 1, 2, 10, STEEL_D)
    p.fill(2, 1, 7, 1, STEEL_D)
    p.box(6, 1, 11, 4, YELLOW)
    p.box(4, 6, 11, 10, SKY)
    p.fill(6, 8, 9, 8, WHITE)
    p.box(13, 5, 20, 10, PAPER)
    p.fill(15, 7, 18, 7, INK)
    p.fill(15, 9, 17, 9, INK)
    p.box(0, 11, 21, 13, WOOD_L)
    legs(p, 2, 19, 14)
    return p.img


def cutting_table():
    """A green cutting mat with a picture in four, scissors beside it."""
    p = Pen(22, 18)
    p.box(0, 4, 21, 12, GREEN_D)
    for x, y, c in ((3, 6, SKY), (8, 6, YELLOW), (3, 9, GREEN_L), (8, 9, RED)):
        p.fill(x, y, x + 3, y + 1, c)
    p.dots(STEEL, (15, 5), (16, 6), (17, 7), (19, 5), (18, 6))
    p.dots(WHITE, (15, 6), (19, 6))
    p.fill(15, 9, 16, 10, RED)
    p.fill(18, 9, 19, 10, RED)
    p.dots(RED, (16, 8), (18, 8))
    p.box(13, 0, 17, 4, STEEL_D)
    p.dots(YELLOW, (14, 0), (16, 0))
    legs(p, 2, 19, 13)
    return p.img


def light_table():
    """A lit glass table, a page being made straight on it, an arrow drawn in red."""
    p = Pen(22, 18)
    p.box(0, 2, 21, 12, STEEL)
    p.fill(2, 4, 19, 10, (250, 246, 214, 255))
    p.fill(4, 5, 10, 9, WHITE)
    p.fill(5, 6, 9, 6, LINE)
    p.fill(5, 8, 8, 8, LINE)
    p.fill(12, 7, 16, 7, RED)
    p.dots(RED, (15, 6), (15, 8), (14, 5), (14, 9))
    p.fill(18, 0, 19, 5, BLUE)
    legs(p, 2, 19, 13)
    return p.img


def pixel_board():
    """A picture made of squares on an easel, three pots of paint under it."""
    p = Pen(22, 18)
    p.fill(10, 0, 11, 1, WOOD)
    p.box(3, 1, 18, 12, WHITE)
    rows = ('.r.r..', 'rrrrr.', '.rrr..', '..r..g', '....gg')
    for y, line in enumerate(rows):
        for x, c in enumerate(line):
            if c != '.':
                p.fill(5 + x * 2, 2 + y * 2, 6 + x * 2, 3 + y * 2, RED if c == 'r' else GREEN)
    p.fill(1, 13, 20, 13, WOOD_L)
    legs(p, 3, 18, 14)
    for x, c in ((7, BLUE), (10, YELLOW), (13, RED)):
        p.fill(x, 14, x + 1, 15, c)
    return p.img


def poster_rolls():
    """A stand of rolled posters, a calendar page pinned to its front."""
    p = Pen(22, 18)
    for i, (x, y, c) in enumerate(((2, 2, PAPER), (6, 0, SKY), (10, 3, YELLOW), (14, 1, PAPER), (17, 3, GREEN_L))):
        p.box(x, y, x + 3, 9, c)
        p.dots(INK, (x + 1, y + 1), (x + 2, y + 1))
    p.box(0, 8, 21, 17, WOOD)
    p.fill(6, 10, 15, 16, WHITE)
    p.fill(6, 10, 15, 11, RED)
    for y in (13, 15):
        for x in (7, 9, 11, 13):
            p.dots(LINE, (x, y))
    return p.img


def folding_table():
    """A sheet half folded, and the little book it becomes."""
    p = Pen(22, 18)
    p.box(1, 5, 11, 10, PAPER)
    p.fill(4, 6, 4, 9, LINE)
    p.fill(8, 6, 8, 9, LINE)
    p.fill(2, 7, 10, 7, LINE)
    p.box(13, 3, 16, 10, SKY)
    p.box(16, 3, 20, 10, WHITE)
    p.fill(18, 5, 18, 6, RED)
    p.fill(5, 3, 9, 3, STEEL)
    p.box(0, 11, 21, 13, WOOD)
    legs(p, 2, 19, 14)
    return p.img


def label_stand():
    """A roll of labels, a stack of letters with a name on each, a square code on a card."""
    p = Pen(22, 18)
    p.d.ellipse((0, 2, 8, 10), fill=WHITE, outline=INK)
    p.dots(INK, (4, 6))
    p.fill(7, 9, 10, 10, WHITE)
    p.dots(RED, (9, 9))
    p.box(13, 0, 21, 8, WHITE)
    for x, y in ((14, 1), (15, 1), (14, 2), (19, 1), (20, 1), (20, 2), (14, 6), (14, 7), (15, 7), (17, 3), (18, 4), (16, 5), (19, 6), (17, 7)):
        p.dots(INK, (x, y))
    p.fill(12, 9, 20, 10, PAPER)
    p.box(0, 11, 21, 13, WOOD_L)
    legs(p, 2, 19, 14)
    return p.img


def ballot_box():
    """A box with a slot, an answer going in, the questions pinned on its front."""
    p = Pen(22, 18)
    p.box(8, 0, 14, 6, WHITE)
    p.dots(GREEN, (10, 2), (10, 4))
    p.fill(12, 2, 12, 2, LINE)
    p.fill(12, 4, 12, 4, LINE)
    p.box(2, 5, 19, 17, BLUE)
    p.fill(6, 6, 16, 6, INK)
    p.fill(6, 9, 15, 15, PAPER)
    for y in (10, 12, 14):
        p.dots(RED, (7, y))
        p.fill(9, y, 13, y, LINE)
    return p.img


def apply_board():
    """Sheets on a line of steps: sent, answered, asked to come."""
    p = Pen(22, 18)
    legs(p, 3, 18, 13)
    p.box(0, 0, 21, 13, WOOD_L)
    for i, c in enumerate((YELLOW, SKY, GREEN_L)):
        x = 2 + i * 6
        p.fill(x, 2, x + 4, 3, c)
        for k in range(3 - i):
            p.fill(x, 5 + k * 3, x + 4, 6 + k * 3, WHITE)
    return p.img


def twin_boxes():
    """Two boxes just alike, and a basket for the one too many."""
    p = Pen(22, 18)
    for x in (0, 7):
        p.box(x, 1, x + 7, 9, SKY)
        p.fill(x + 2, 3, x + 5, 5, PAPER)
        p.fill(x + 2, 7, x + 5, 7, BLUE)
    p.box(16, 4, 21, 9, STEEL)
    for y in (6, 8):
        p.dots(STEEL_D, (17, y), (19, y))
    p.fill(17, 2, 19, 4, PAPER)
    p.box(0, 10, 21, 12, WOOD)
    legs(p, 2, 19, 13)
    return p.img


def key_hooks():
    """A board of hooks with a tag to each thing, and a wheel that says whose turn a chore is."""
    p = Pen(22, 18)
    legs(p, 3, 18, 13)
    p.box(0, 0, 21, 13, WOOD_L)
    for i, c in enumerate((YELLOW, STEEL, RED)):
        x = 2 + i * 3
        p.dots(INK, (x, 2))
        p.fill(x, 3, x, 6 + i % 2, c)
        p.dots(c, (x + 1, 5 + i % 2))
        p.fill(x, 9, x + 1, 10, PAPER)
    p.d.ellipse((11, 2, 19, 10), fill=WHITE, outline=INK)
    p.fill(15, 4, 15, 6, RED)
    p.dots(GREEN, (13, 7), (17, 7))
    p.dots(BLUE, (15, 8))
    return p.img


def sorting_table():
    """Slips laid out in rows and columns, one row put right."""
    p = Pen(22, 18)
    p.box(0, 0, 21, 11, WHITE)
    p.fill(1, 1, 20, 2, GREEN_L)
    for y in (4, 6, 8):
        for x in (2, 8, 14):
            p.fill(x, y, x + 3 + (x + y) % 2, y, BLUE if y == 6 else LINE)
    for x in (6, 13):
        p.fill(x, 1, x, 10, LINE)
    p.fill(0, 12, 21, 12, WOOD)
    legs(p, 2, 19, 13)
    return p.img


def writing_desk():
    """The home shop's (either of them): a small desk with a notebook, a sealed letter and a little calculator."""
    p = Pen(22, 18)
    p.box(2, 4, 9, 10, RED)
    p.fill(4, 6, 7, 7, PAPER)
    p.box(11, 2, 19, 7, PAPER)
    p.dots(LINE, (12, 3), (13, 4), (14, 5), (15, 5), (16, 5), (17, 4), (18, 3))
    p.dots(RED, (15, 6))
    p.box(12, 7, 18, 10, STEEL_D)
    p.dots(GREEN_L, (13, 8), (14, 8))
    p.dots(WHITE, (16, 8), (16, 9), (14, 9))
    p.box(0, 11, 21, 13, WOOD)
    legs(p, 2, 19, 14)
    return p.img


def note_board():
    """A cork board on legs, slips pinned all over it."""
    p = Pen(22, 18)
    legs(p, 3, 18, 13)
    p.box(0, 0, 21, 13, (196, 150, 98, 255))
    for x, y, c in ((2, 2, YELLOW), (8, 3, PAPER), (15, 2, SKY), (3, 8, PAPER), (9, 9, GREEN_L), (15, 7, YELLOW)):
        p.fill(x, y, x + 4, y + 3, c)
        p.dots(RED, (x + 2, y))
        p.fill(x + 1, y + 2, x + 3, y + 2, LINE)
    return p.img


def route_board():
    """The way round the town on a stand: a path from flag to flag, the last one red."""
    p = Pen(22, 18)
    legs(p, 3, 18, 13)
    p.box(0, 0, 21, 13, GREEN_L)
    for x, y in ((3, 10), (4, 10), (5, 9), (6, 8), (7, 7), (8, 7), (9, 7), (10, 8), (11, 9), (12, 9), (13, 8), (14, 7), (15, 6), (16, 5)):
        p.dots(PAPER, (x, y))
    for x, y, c in ((3, 8, YELLOW), (8, 5, YELLOW), (12, 7, YELLOW), (17, 3, RED)):
        p.dots(INK, (x, y), (x, y + 1))
        p.dots(c, (x + 1, y), (x + 1, y - 1), (x, y - 1))
    return p.img


def planner():
    """The month on a stand, its days in rows, one of them ringed."""
    p = Pen(22, 18)
    p.fill(4, 13, 5, 17, WOOD_D)
    p.fill(16, 13, 17, 17, WOOD_D)
    p.box(1, 0, 20, 13, WHITE)
    p.fill(2, 1, 19, 3, RED)
    p.dots(WHITE, (6, 2), (7, 2), (8, 2), (12, 2), (13, 2))
    for y in (5, 7, 9, 11):
        for x in range(4, 19, 3):
            p.dots(LINE, (x, y))
    p.box(12, 6, 14, 8, WHITE, RED)
    p.fill(4, 9, 8, 9, BLUE)
    return p.img


def timer_shelf():
    """An hourglass, a kitchen timer and a tear-off number on a low shelf."""
    p = Pen(22, 18)
    p.fill(1, 1, 6, 1, WOOD_D)
    p.fill(1, 9, 6, 9, WOOD_D)
    p.box(2, 2, 5, 4, SKY)
    p.box(2, 6, 5, 8, SKY)
    p.dots(YELLOW, (3, 4), (4, 4), (3, 5), (4, 5), (3, 7), (4, 7), (3, 8), (4, 8))
    p.d.ellipse((7, 2, 14, 9), fill=RED, outline=INK)
    p.fill(9, 4, 12, 7, WHITE)
    p.dots(INK, (11, 4), (11, 5), (10, 5))
    p.fill(10, 0, 11, 1, STEEL_D)
    p.box(15, 2, 20, 9, PAPER)
    p.fill(16, 3, 19, 3, RED)
    p.dots(INK, (17, 5), (18, 5), (18, 6), (17, 7), (17, 8), (18, 8))
    p.box(0, 10, 21, 12, WOOD_L)
    legs(p, 2, 19, 13)
    return p.img


def tripod():
    """A camera on three legs."""
    p = Pen(22, 18)
    for i in range(8):
        p.dots(WOOD_D, (10 - i // 2, 10 + i), (11 + i // 2, 10 + i), (9 - i // 2, 10 + i), (12 + i // 2, 10 + i))
    p.fill(10, 10, 11, 16, WOOD_D)
    p.box(7, 0, 12, 2, STEEL_D)
    p.box(3, 2, 18, 10, STEEL_D)
    p.fill(4, 3, 17, 4, STEEL)
    p.d.ellipse((7, 3, 14, 9), fill=INK, outline=INK)
    p.fill(9, 5, 12, 7, SKY)
    p.dots(WHITE, (9, 5))
    p.dots(RED, (16, 6))
    return p.img


def game_box():
    """A low table with a number puzzle, a picture puzzle and a piece of a jigsaw."""
    p = Pen(22, 18)
    p.box(1, 2, 9, 10, WHITE)
    for i in (3, 6):
        p.fill(1 + i, 3, 1 + i, 9, LINE)
        p.fill(2, 2 + i, 8, 2 + i, LINE)
    p.dots(INK, (3, 4), (6, 7), (8, 4))
    p.box(12, 1, 20, 7, SKY)
    p.dots(INK, (14, 3), (18, 3), (14, 5), (15, 6), (16, 6), (17, 6), (18, 5))
    p.box(12, 8, 16, 10, YELLOW)
    p.box(18, 8, 20, 10, GREEN_L)
    p.box(0, 11, 21, 13, WOOD)
    legs(p, 2, 19, 14)
    return p.img


def news_rack():
    """The print shop's: this week's paper over last week's, folded over the bars of a rack."""
    p = Pen(22, 18)
    p.fill(1, 0, 1, 17, WOOD_D)
    p.fill(20, 0, 20, 17, WOOD_D)
    for y, dx in ((1, 0), (9, 1)):
        p.fill(1, y, 20, y, WOOD)
        p.box(3 + dx, y, 17 + dx, y + 6, PAPER)
        p.fill(5 + dx, y + 1, 15 + dx, y + 1, INK)
        p.fill(5 + dx, y + 3, 8 + dx, y + 5, LINE)
        p.fill(10 + dx, y + 3, 15 + dx, y + 3, LINE)
        p.fill(10 + dx, y + 5, 14 + dx, y + 5, LINE)
    p.dots(RED, (4, 2), (5, 10))
    return p.img


def folk_book():
    """The bookshop's: a thick album open on a stand, a neighbour's likeness on each page."""
    p = Pen(22, 18)
    p.box(0, 1, 10, 11, PAPER)
    p.box(10, 1, 20, 11, PAPER)
    p.fill(10, 2, 10, 10, WOOD_D)
    for x, coat in ((3, BLUE), (13, RED)):
        p.box(x, 3, x + 4, 8, SKY)
        p.fill(x + 1, 4, x + 3, 5, (232, 184, 142, 255))
        p.fill(x + 1, 4, x + 3, 4, INK)
        p.fill(x + 1, 6, x + 3, 7, coat)
        p.fill(x, 10, x + 4, 10, LINE)
    p.box(0, 11, 21, 13, WOOD)
    legs(p, 2, 19, 14)
    return p.img


def portrait_corner():
    """The studio's: a painted cloth hung for a photograph of everyone, and a portfolio leaning on its foot."""
    p = Pen(22, 18)
    p.fill(0, 0, 21, 1, WOOD_D)
    p.fill(1, 1, 1, 17, WOOD_D)
    p.fill(20, 1, 20, 17, WOOD_D)
    p.fill(3, 2, 18, 13, SKY)
    p.fill(3, 10, 18, 13, GREEN_L)
    p.d.ellipse((13, 3, 16, 6), fill=YELLOW)
    p.fill(5, 5, 8, 5, WHITE)
    p.fill(4, 6, 9, 6, WHITE)
    p.fill(3, 14, 18, 14, GREEN)
    p.box(11, 10, 18, 17, RED)
    p.fill(13, 12, 16, 13, PAPER)
    return p.img


def lantern_shelf():
    """The flower shop's: paper lanterns for the river, shaped like water lilies, on two boards."""
    p = Pen(22, 18)
    p.fill(1, 2, 1, 17, WOOD_D)
    p.fill(20, 2, 20, 17, WOOD_D)
    for y, row in ((8, ((3, RED), (12, YELLOW))), (15, ((4, YELLOW), (12, RED)))):
        p.fill(0, y, 21, y + 1, WOOD)
        for x, c in row:
            p.fill(x, y - 2, x + 6, y - 1, c)
            p.dots(c, (x, y - 3), (x + 2, y - 3), (x + 4, y - 3), (x + 6, y - 3))
            p.fill(x + 3, y - 5, x + 3, y - 3, WHITE)
            p.dots(YELLOW, (x + 3, y - 6))
    return p.img


# The home shop is the cafe or the study: the same six in both, clear of all that is ever gathered there (growth.py).
HOMES = {writing_desk: (84, 40), note_board: (124, 38), planner: (150, 38), route_board: (175, 42), timer_shelf: (200, 40), tripod: (260, 40), game_box: (223, 40)}
LEFT, RIGHT = (236, 35), (262, 35)
# Three more places against the wall: under each of the first two windows, and under the third.
FIRST, SECOND, THIRD = (24, 37), (54, 37), (200, 37)
SHOPS = {
    'bookshop': (reading_list, paper_trays), 'studio': (plan_drawers, projector), 'print': (photo_rack, sample_trays),
    'post': (card_index, letter_rack), 'workshop': (file_box, graph_board), 'flowershop': (day_book, seed_chart),
}
MORE = {
    'bookshop': {typewriter: FIRST, two_pages: SECOND, copy_stand: THIRD, folk_book: (90, 38)},
    'studio': {cutting_table: FIRST, light_table: SECOND, pixel_board: (200, 41), portrait_corner: (92, 38)},
    'print': {poster_rolls: FIRST, folding_table: (84, 37), label_stand: THIRD, news_rack: (158, 38)},
    'post': {ballot_box: FIRST, apply_board: SECOND},
    'workshop': {twin_boxes: FIRST, key_hooks: SECOND, sorting_table: THIRD},
    'flowershop': {lantern_shelf: (90, 38)},
}


if __name__ == '__main__':
    for name in ('cafe', 'study'):
        img = load(f'{name}-room')
        for draw, at in HOMES.items():
            img.alpha_composite(draw(), at)
        img.save(OUT / f'{name}-room.png')
        finished(name)
    for name, (one, other) in SHOPS.items():
        img = load(f'{name}-room')
        img.alpha_composite(one(), LEFT)
        img.alpha_composite(other(), RIGHT)
        for draw, at in MORE.get(name, {}).items():
            img.alpha_composite(draw(), at)
        img.save(OUT / f'{name}-room.png')
        finished(name)
    room = load('bakery-room')
    room.alpha_composite(menu(), (263, 27))
    room.alpha_composite(basket(), (245, 28))
    room.save(OUT / 'bakery-room.png')
    shelf = next(p for p in json.loads((OUT / 'pieces.json').read_text(encoding='utf8'))['bakery']['pieces'] if p['name'] == 'shelf')
    sheet = load('bakery-pieces')
    # Where the recipe book stands: 28, 114 in the room.
    sheet.alpha_composite(cookbook(), (28 - shelf['x'], shelf['sy'] + 114 - shelf['y']))
    sheet.save(OUT / 'bakery-pieces.png')
    finished('bakery')
