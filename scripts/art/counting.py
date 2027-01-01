"""Compose the counting house (账房, docs/clinic.md): its room, the person in it, and its front, the last on the river street.

Made the way school.py makes the school, whose bare room is used here in other colours: a dark green lower wall, reddish boards.
The person is Aqian's sheet in other colours, the front the bookshop's. All that stands or hangs in the room is drawn here by
hand: the desk with the green lamp, the table with the big abacus, the cabinet of ledgers, the scale with the goods, the notice
board, the order book and the clock with its time cards.
Reads and writes assets/sprites/: countinghouse.png, countinghouse-room.png, countinghouse-pieces.png, accountant.png,
`countinghouse` in pieces.json; the river street's three strips and river.json are made longer once, and the faces get a row.
Run: py -3.12 scripts/art/counting.py (after school.py)
"""
import colorsys

import clinic as c
from clinic import INK, LINE, OUT, PAPER, RED, SHADOW, STEEL, STEEL_D, WHITE, WOOD, WOOD_D, WOOD_L, Pen, load
from school import bare

GREEN, GREEN_D, GREEN_L = (70, 128, 96, 255), (46, 88, 70, 255), (128, 188, 142, 255)
GOLD, GOLD_D, PLUM, NAVY = (236, 188, 84, 255), (184, 132, 56, 255), (130, 74, 96, 255), (76, 96, 140, 255)


def counter():
    """The desk: a green lamp, an open ledger, coins in little piles, a stamp."""
    p = Pen(60, 28)
    p.box(0, 9, 59, 13, WOOD)
    p.box(0, 13, 59, 26, WOOD_D)
    p.fill(1, 24, 58, 25, INK)
    p.box(6, 15, 53, 22, WOOD)
    p.fill(8, 17, 51, 17, WOOD_L)
    p.box(5, 0, 15, 4, GREEN)
    p.fill(6, 1, 14, 1, GREEN_L)
    p.fill(10, 5, 10, 8, GOLD_D)
    p.fill(7, 8, 13, 8, GOLD_D)
    p.box(20, 4, 27, 9, PAPER)
    p.box(27, 4, 34, 9, PAPER)
    for y in (6, 8):
        p.fill(22, y, 25, y, LINE)
        p.fill(29, y, 32, y, LINE)
    for x, n in ((40, 3), (44, 5), (48, 2)):
        p.fill(x, 9 - n, x + 2, 8, GOLD)
        p.fill(x, 8, x + 2, 8, GOLD_D)
    p.fill(54, 3, 55, 5, WOOD_L)
    p.box(52, 5, 57, 8, RED)
    p.fill(0, 27, 59, 27, SHADOW)
    return p.img


def table():
    """The table with the big abacus on it and a spike of slips beside it."""
    p = Pen(58, 26)
    p.box(0, 13, 57, 16, WOOD_L)
    p.fill(1, 17, 56, 18, WOOD_D)
    p.box(2, 17, 5, 24, WOOD)
    p.box(52, 17, 55, 24, WOOD)
    p.fill(6, 21, 51, 21, WOOD_D)
    p.box(9, 0, 41, 13, WOOD_D)
    p.fill(11, 2, 39, 11, PAPER)
    p.fill(11, 5, 39, 5, WOOD_D)
    for i in range(7):
        x = 12 + i * 4
        p.fill(x, 2, x, 11, LINE)
        up, low = i % 2, (i * 3) % 4
        p.fill(x - 1, 3 + up, x + 1, 3 + up, RED)
        for k in range(4):
            p.fill(x - 1, 6 + k + (1 if k >= low else 0), x + 1, 6 + k + (1 if k >= low else 0), (PLUM, GOLD_D)[k % 2])
    p.fill(48, 3, 48, 12, STEEL_D)
    for i, w in enumerate((3, 2, 4)):
        p.fill(48 - w, 6 + i * 2, 48 + w, 7 + i * 2, (PAPER, WHITE, GOLD)[i])
    p.fill(0, 25, 57, 25, SHADOW)
    return p.img


def cabinet():
    """The cabinet of ledgers: tall spines with labels on two shelves, a strongbox below."""
    p = Pen(48, 50)
    p.box(0, 0, 47, 48, WOOD_D)
    p.fill(1, 1, 46, 2, WOOD)
    cols = (GREEN, PLUM, NAVY, RED, GREEN, GOLD_D, NAVY, PLUM)
    for r, y in enumerate((4, 19)):
        p.box(3, y, 44, y + 13, INK)
        for i in range(8):
            x, tall = 4 + i * 5, 11 if (i + r) % 3 else 9
            p.fill(x, y + 13 - tall, x + 3, y + 12, cols[(i + r * 3) % 8])
            p.fill(x + 1, y + 16 - tall, x + 2, y + 17 - tall, PAPER)
        p.fill(3, y + 13, 44, y + 13, WOOD_L)
    p.box(8, 34, 39, 47, STEEL)
    p.fill(9, 35, 38, 35, WHITE)
    p.d.ellipse((20, 37, 27, 44), fill=STEEL_D, outline=INK)
    p.dots(GOLD, (23, 40), (24, 41), (23, 39), (24, 42))
    p.fill(33, 39, 34, 42, GOLD_D)
    p.fill(0, 49, 47, 49, SHADOW)
    return p.img


def goods():
    """Two crates and a sack, and the scale they are weighed on."""
    p = Pen(59, 28)
    p.box(0, 12, 18, 26, WOOD_L)
    p.fill(1, 16, 17, 16, WOOD_D)
    p.fill(1, 21, 17, 21, WOOD_D)
    p.box(4, 2, 16, 12, WOOD)
    p.fill(5, 7, 15, 7, WOOD_D)
    p.fill(8, 4, 12, 5, PAPER)
    p.d.ellipse((20, 11, 33, 26), fill=(214, 194, 150, 255), outline=INK)
    p.box(24, 8, 29, 12, (214, 194, 150, 255))
    p.fill(24, 12, 29, 12, RED)
    p.box(37, 21, 58, 26, STEEL)
    p.fill(38, 22, 57, 22, WHITE)
    p.fill(47, 13, 48, 20, STEEL_D)
    p.box(41, 0, 54, 13, PAPER)
    p.d.ellipse((43, 2, 52, 11), fill=WHITE, outline=STEEL_D)
    p.dots(RED, (47, 6), (48, 5), (49, 4))
    p.dots(INK, (47, 3), (44, 7), (51, 7))
    p.fill(0, 27, 58, 27, SHADOW)
    return p.img


def board():
    """The notice board: a table of figures ruled up, two slips pinned beside it."""
    p = Pen(53, 32)
    p.box(0, 0, 52, 31, WOOD_L)
    p.fill(2, 2, 50, 29, (196, 150, 98, 255))
    p.box(4, 4, 32, 27, PAPER)
    p.fill(5, 5, 31, 7, GREEN_L)
    for y in (11, 15, 19):
        p.fill(6, y, 14, y, LINE)
        p.fill(18, y, 22, y, LINE)
        p.fill(26, y, 30, y, LINE)
    p.fill(6, 22, 30, 22, INK)
    p.fill(24, 24, 30, 25, RED)
    p.box(36, 5, 48, 14, WHITE)
    p.fill(38, 9, 46, 9, LINE)
    p.fill(38, 11, 43, 11, LINE)
    p.box(37, 17, 47, 27, GOLD)
    p.fill(39, 21, 45, 21, GOLD_D)
    p.fill(39, 23, 43, 23, GOLD_D)
    p.dots(RED, (18, 3), (42, 4), (42, 16))
    return p.img


def orderbook():
    """The order book on its nail, a day's ribbon hanging out of it."""
    p = Pen(16, 22)
    p.dots(INK, (7, 0), (8, 0))
    p.dots(WOOD_D, (6, 1), (9, 1), (5, 2), (10, 2), (4, 3), (11, 3))
    p.box(1, 4, 14, 19, PLUM)
    p.fill(2, 5, 3, 18, INK)
    p.fill(6, 7, 12, 11, PAPER)
    p.fill(7, 9, 11, 9, LINE)
    p.fill(11, 19, 12, 21, GOLD)
    return p.img


def timecards():
    """The clock for the hours, and under it the rack with a card for each."""
    p = Pen(23, 24)
    p.box(5, 0, 17, 11, WOOD)
    p.d.ellipse((7, 1, 15, 9), fill=WHITE, outline=INK)
    p.fill(11, 3, 11, 5, INK)
    p.fill(11, 5, 13, 5, INK)
    p.box(0, 13, 22, 23, WOOD_D)
    for i in range(4):
        x = 2 + i * 5
        p.fill(x, 12 + i % 2, x + 3, 20, (PAPER, GREEN_L, PAPER, GOLD)[i])
        p.fill(x + 1, 15, x + 2, 15, LINE)
    p.fill(1, 19, 21, 22, WOOD)
    return p.img


BOARD_AT, BOOK_AT, CARDS_AT = (126, 13), (238, 24), (259, 23)


def room():
    img = bare('bookshop-room', lambda r, g, b: (min(255, round(r * 1.18 + 20)), min(255, round(g * 1.0 + 12)), min(255, round(b * 1.1 + 16))),
               lambda r, g, b: (max(0, r - 6), max(0, g - 18), max(0, b - 34)))
    img.alpha_composite(board(), BOARD_AT)
    img.alpha_composite(orderbook(), BOOK_AT)
    img.alpha_composite(timecards(), CARDS_AT)
    return img


def recolour(img):
    """Aqian's colours to the accountant's: the grey hair to a dark brown. All the rest stays."""
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            if not a:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if s < 0.12 and 0.4 < v < 0.72:
                px[x, y] = (round(r * 0.72), round(g * 0.5), round(b * 0.4), a)
    return img


def sign():
    """A gold coin over the door."""
    p = Pen(17, 17)
    p.d.ellipse((0, 0, 16, 16), fill=GOLD, outline=INK)
    p.d.ellipse((3, 3, 13, 13), outline=GOLD_D)
    p.box(6, 6, 10, 10, WHITE, GOLD_D)
    return p.img


if __name__ == '__main__':
    room().save(OUT / 'countinghouse-room.png')
    c.pieces('countinghouse', {'table': (table(), 122, 102, 10), 'shelf': (cabinet(), 6, 156, 14), 'counter': (counter(), 216, 96, 8), 'workbench': (goods(), 124, 158, 10)})
    c.finished('countinghouse')
    c.person('accountant', 'aqian', 5, 14, recolour)
    c.street('countinghouse', 1120, 1248, (164, 186, 158), (184, 132, 56, 255), sign(), 520)
