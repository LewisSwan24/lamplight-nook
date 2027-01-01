"""Compose the school (学堂, docs/clinic.md): its room, the person in it, and its front on the river street after the clinic.

Made the way clinic.py makes the clinic, whose helpers are used here: the bare wall, windows and small blackboard come from
the post office's finished room and the boards of the floor from the bookshop's, in other colours; the person is Fangjie's
sheet in other colours, the front the bookshop's. All that stands or hangs in the room is drawn here by hand: the teacher's
desk, the table with the globe, the cabinet of cards, the pupils' desks, the long blackboard, the roll book and the score board.
Reads and writes assets/sprites/: school.png, school-room.png, school-pieces.png, teacher.png, `school` in pieces.json; the river
street's three strips and river.json are made longer once, and the faces get a row.
Run: py -3.12 scripts/art/school.py (after clinic.py)
"""
import colorsys

import clinic as c
from clinic import INK, LINE, OUT, PAPER, RED, SHADOW, WHITE, WOOD, WOOD_D, WOOD_L, Pen, load

BLUE, BLUE_D, BLUE_L = (92, 126, 176, 255), (62, 86, 130, 255), (150, 180, 214, 255)
BOARD, BOARD_L, CHALK = (52, 86, 78, 255), (74, 112, 100, 255), (232, 238, 226, 255)
YELLOW, GREEN = (236, 188, 84, 255), (104, 156, 96, 255)


def counter():
    """The teacher's desk: exercise books in a pile, a hand bell, an apple, a red pen lying by an open one."""
    p = Pen(60, 28)
    p.box(0, 9, 59, 13, WOOD_L)
    p.box(0, 13, 59, 26, WOOD)
    p.fill(1, 24, 58, 25, WOOD_D)
    for x in (4, 40):
        p.box(x, 15, x + 14, 22, WOOD_L)
        p.fill(x + 6, 18, x + 8, 18, INK)
    for i, col in enumerate((BLUE, YELLOW, RED, GREEN)):
        p.fill(6 + i % 2, 7 - i * 2, 17 + i % 2, 8 - i * 2, col)
        p.fill(17 + i % 2, 7 - i * 2, 18 + i % 2, 8 - i * 2, PAPER)
    p.box(24, 5, 32, 9, PAPER)
    p.fill(26, 7, 30, 7, LINE)
    p.fill(34, 8, 38, 8, RED)
    p.d.ellipse((43, 4, 48, 9), fill=RED, outline=INK)
    p.dots(GREEN, (46, 3), (47, 2))
    p.fill(53, 1, 53, 3, WOOD_D)
    p.box(51, 4, 55, 8, YELLOW)
    p.fill(0, 27, 59, 27, SHADOW)
    return p.img


def table():
    """The table for looking things up: a globe on its stand, the lesson book open, two more beside it."""
    p = Pen(58, 27)
    p.box(0, 14, 57, 17, WOOD_L)
    p.fill(1, 18, 56, 19, WOOD_D)
    p.box(2, 18, 5, 25, WOOD)
    p.box(52, 18, 55, 25, WOOD)
    p.fill(6, 22, 51, 22, WOOD_D)
    p.d.ellipse((4, 0, 14, 10), fill=BLUE_L, outline=INK)
    p.fill(6, 3, 9, 5, GREEN)
    p.fill(10, 6, 12, 7, GREEN)
    p.dots(GREEN, (7, 6), (11, 3))
    p.fill(9, 11, 9, 12, WOOD_D)
    p.fill(6, 13, 12, 13, WOOD_D)
    c.book(p, 19, 7, 22)
    p.fill(20, 8, 28, 12, PAPER)
    p.fill(22, 9, 24, 11, BLUE)
    p.fill(26, 9, 28, 9, LINE)
    p.fill(26, 11, 28, 11, LINE)
    p.fill(20, 14, 40, 14, BLUE_D)
    p.box(45, 10, 54, 13, RED)
    p.box(46, 7, 53, 10, BLUE)
    p.fill(0, 26, 57, 26, SHADOW)
    return p.img


def cabinet():
    """The cabinet of cards: a row of cards to learn standing on top, small labelled drawers, picture cards pinned to one side."""
    p = Pen(48, 50)
    for i, col in enumerate((YELLOW, BLUE_L, RED, GREEN)):
        x = 4 + i * 10
        p.box(x, 0, x + 8, 8, PAPER)
        p.fill(x + 3, 2, x + 5, 5, col)
    p.box(0, 8, 47, 48, WOOD)
    p.fill(1, 9, 46, 10, WOOD_L)
    for r in range(5):
        for k in range(4):
            x, y = 3 + k * 11, 12 + r * 7
            p.box(x, y, x + 9, y + 6, WOOD_L)
            p.fill(x + 3, y + 2, x + 6, y + 3, (YELLOW, PAPER, BLUE_L, PAPER)[(r + k) % 4])
            p.dots(WOOD_D, (x + 4, y + 5), (x + 5, y + 5))
    p.fill(0, 49, 47, 49, SHADOW)
    return p.img


def desks():
    """Two pupils' desks side by side, a stool behind each, a book on one and a pencil box on the other."""
    p = Pen(59, 26)
    for x, col in ((0, BLUE), (32, RED)):
        p.box(x + 8, 0, x + 18, 3, WOOD)
        p.box(x + 9, 3, x + 10, 8, WOOD_D)
        p.box(x + 16, 3, x + 17, 8, WOOD_D)
        p.box(x, 8, x + 26, 12, WOOD_L)
        p.box(x + 1, 12, x + 25, 17, WOOD)
        p.fill(x + 9, 14, x + 17, 15, INK)
        p.box(x + 1, 17, x + 3, 24, WOOD_D)
        p.box(x + 23, 17, x + 25, 24, WOOD_D)
        p.fill(x + 1, 25, x + 25, 25, SHADOW)
        p.box(x + 4, 6, x + 12, 9, PAPER if x == 0 else col)
        p.fill(x + 17, 9, x + 22, 9, col)
    p.fill(6, 8, 10, 8, LINE)
    return p.img


def longboard():
    """The long blackboard with what is for tonight chalked up, three lines, one of them ticked, and the ledge with its chalk."""
    p = Pen(53, 32)
    p.box(0, 0, 52, 28, WOOD_L)
    p.box(2, 2, 50, 26, BOARD)
    p.fill(3, 3, 49, 3, BOARD_L)
    p.fill(6, 6, 24, 6, CHALK)
    p.fill(6, 7, 14, 7, BOARD_L)
    for i, w in enumerate((20, 16, 26)):
        y = 11 + i * 5
        p.box(6, y - 1, 9, y + 2, BOARD, CHALK)
        p.fill(13, y, 13 + w, y, CHALK)
    p.dots(YELLOW, (7, 11), (8, 12), (9, 10), (10, 9))
    p.d.ellipse((39, 6, 47, 14), outline=YELLOW)
    p.fill(43, 8, 43, 10, YELLOW)
    p.fill(43, 10, 45, 10, YELLOW)
    p.box(0, 28, 52, 31, WOOD)
    p.fill(14, 28, 18, 28, WHITE)
    p.fill(22, 28, 24, 28, YELLOW)
    p.box(36, 26, 44, 29, BLUE_D)
    return p.img


def rollbook():
    """The roll and marks, a book hung on its nail by a string: names down, ticks across."""
    p = Pen(16, 22)
    p.dots(INK, (7, 0), (8, 0))
    p.dots(WOOD_D, (6, 1), (9, 1), (5, 2), (10, 2), (4, 3), (11, 3))
    p.box(1, 4, 14, 20, PAPER)
    p.fill(2, 5, 3, 19, RED)
    for y in (7, 10, 13, 16):
        p.fill(5, y, 8, y, LINE)
        p.dots(GREEN if y != 13 else RED, (10, y), (12, y))
    return p.img


def scoreboard():
    """The score board: two numbers to flip, and under them the pot with the lots to draw."""
    p = Pen(23, 24)
    p.dots(INK, (6, 0), (16, 0))
    p.box(0, 1, 22, 12, BLUE_D)
    for x, dots in ((2, ((3, 0), (3, 1), (3, 2), (3, 3), (3, 4))), (12, ((2, 0), (3, 0), (4, 1), (3, 2), (2, 3), (2, 4), (3, 4), (4, 4)))):
        p.box(x, 3, x + 8, 10, PAPER)
        p.dots(RED, *((x + 1 + dx, 4 + dy) for dx, dy in dots))
    p.fill(3, 21, 19, 21, WOOD_D)
    p.box(7, 16, 15, 21, GREEN)
    for x, y in ((8, 14), (10, 13), (12, 13), (14, 14)):
        p.fill(x, y, x, 16, YELLOW)
        p.dots(RED, (x, y))
    p.fill(2, 22, 20, 23, WOOD)
    return p.img


BOARD_AT, ROLL_AT, SCORE_AT = (126, 13), (238, 24), (259, 23)


def bare(floor_from, floor, lower):
    """The post office's room with nothing on the wall but windows, the small blackboard and the door; boards for a floor.
    `floor` and `lower`: what becomes of a pixel of the boards and of the lower wall."""
    img, books, boards = load('post-room'), load('bookshop-room'), load(floor_from)
    for x in range(124, 176, 16):
        img.paste(img.crop((176, 16, 192, 48)), (x, 16))
    for x in range(228, 284, 16):
        img.paste(img.crop((176, 16, 176 + min(16, 285 - x), 48)), (x, 16))
    img.paste(books.crop((92, 14, 121, 38)), (92, 14))
    px, bx = img.load(), boards.load()
    for y in range(c.H):
        for x in range(c.W):
            r, g, b, a = px[x, y]
            window = y < 40 and (14 <= x < 44 or 50 <= x < 80 or 91 <= x < 122 or 195 <= x < 225)
            door = 286 <= x < 306 and y < 48 or y >= 176 or y >= 168 and 150 <= x < 170
            if (window or 278 <= x < 312) and 30 <= y < 48 and g > r + 14 and r < 150:
                # The wall that shows beside a curtain and the door.
                px[x, y] = lower(r, g, b) + (a,)
                continue
            if window or door or y < 21:
                continue
            if y >= 48:
                # Where the bookshop has something standing on its floor the boards of the next stretch are laid.
                px[x, y] = floor(*bx[x if y >= 58 else (x % 60) + 20, y if y >= 58 else y + 16][:3]) + (a,)
            elif g > r + 14:
                px[x, y] = lower(r, g, b) + (a,)
    return img


def room():
    img = bare('bookshop-room', lambda r, g, b: (min(255, round(r * 1.36 + 26)), min(255, round(g * 1.36 + 24)), min(255, round(b * 1.36 + 22))),
               lambda r, g, b: (min(255, r + 60), min(255, g + 28), min(255, b + 66)))
    img.alpha_composite(longboard(), BOARD_AT)
    img.alpha_composite(rollbook(), ROLL_AT)
    img.alpha_composite(scoreboard(), SCORE_AT)
    return img


def recolour(img):
    """Fangjie's colours to the teacher's: the green to a dark red, the brown hair to nearly black. Outlines and skin stay."""
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            if not a:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if 0.2 < h < 0.45 and s > 0.25:
                k = 0.4 + v * 0.7
                px[x, y] = (round(176 * k), round(74 * k), round(78 * k), a)
            elif (h < 0.06 or h > 0.95) and 0.3 < s and v < 0.62:
                px[x, y] = (round(r * 0.52), round(g * 0.66), round(b * 0.86), a)
    return img


def sign():
    """An open book over the door."""
    p = Pen(21, 17)
    p.d.ellipse((2, 0, 18, 16), fill=YELLOW, outline=INK)
    p.box(4, 5, 10, 11, WHITE)
    p.box(10, 5, 16, 11, WHITE)
    for y in (7, 9):
        p.fill(6, y, 8, y, BLUE)
        p.fill(12, y, 14, y, BLUE)
    return p.img


if __name__ == '__main__':
    room().save(OUT / 'school-room.png')
    c.pieces('school', {'table': (table(), 122, 102, 10), 'shelf': (cabinet(), 6, 156, 14), 'counter': (counter(), 216, 96, 8), 'workbench': (desks(), 124, 158, 10)})
    c.finished('school')
    c.person('teacher', 'fangjie', 10, 13, recolour)
    c.street('school', 960, 1088, (232, 206, 150), (176, 74, 78, 255), sign(), 520)
