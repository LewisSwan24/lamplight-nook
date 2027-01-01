"""Compose the clinic (诊所, docs/clinic.md): its room, the person in it, and its front on the river street.

The raw packs are not needed: the bare floor, wall, windows and blackboard are taken from two finished rooms (post-room,
bookshop-room), the plants, the lamp and the chairs from the post office's pieces, the person is Xiaozhe's sheet in
other colours, and the front is the bookshop's, its stone painted white and green. All that stands in the room is drawn
here by hand: the desk with the record book, the big book on its table, the medicine cabinet, the couch with the blood
pressure meter, the chart of the body and the notebook on the wall.
Reads and writes assets/sprites/: clinic.png, clinic-room.png, clinic-pieces.png, clinician.png, `clinic` in pieces.json; the river
street's three strips and river.json are made longer once (run it again and they stay as they are).
Run: py -3.12 scripts/art/clinic.py
"""
import colorsys
import json
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / 'assets/sprites'
INK = (58, 42, 58, 255)
WHITE, SHEET, SHADE = (246, 248, 244, 255), (226, 234, 232, 255), (190, 204, 206, 255)
GREEN, GREEN_D, GREEN_L = (92, 160, 140, 255), (62, 118, 108, 255), (150, 204, 184, 255)
WOOD, WOOD_D, WOOD_L = (176, 122, 80, 255), (122, 80, 58, 255), (212, 162, 108, 255)
PAPER, LINE = (250, 244, 226, 255), (170, 160, 150, 255)
RED, SKIN, SKIN_D = (206, 72, 66, 255), (240, 190, 156, 255), (208, 150, 122, 255)
STEEL, STEEL_D = (150, 160, 176, 255), (98, 106, 126, 255)
SHADOW = (42, 34, 51, 70)
W, H = 320, 180


def load(name):
    return Image.open(OUT / f'{name}.png').convert('RGBA')


class Pen:
    def __init__(self, w, h):
        self.img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def box(self, x0, y0, x1, y1, fill, line=INK):
        self.d.rectangle((x0, y0, x1, y1), fill=fill, outline=line)

    def fill(self, x0, y0, x1, y1, c):
        self.d.rectangle((x0, y0, x1, y1), fill=c)

    def dots(self, c, *points):
        for p in points:
            self.img.putpixel(p, c)


def cross(p, x, y, c, r=2):
    p.fill(x - r, y, x + r, y, c)
    p.fill(x, y - r, x, y + r, c)


def book(p, x, y, w=18):
    """A thick book lying open: two pages with lines, a small figure on the left one."""
    m = x + w // 2
    p.box(x, y, m, y + 6, PAPER)
    p.box(m, y, x + w, y + 6, PAPER)
    p.fill(x + 1, y + 7, x + w - 1, y + 7, GREEN_D)
    p.dots(RED, (x + 4, y + 2), (x + 4, y + 3), (x + 3, y + 3), (x + 5, y + 3), (x + 4, y + 4))
    for i in (2, 4):
        p.fill(m + 2, y + i, x + w - 2, y + i, LINE)


def counter():
    """The front desk: white with a green cross, the open record book and a lamp of a pen jar on it."""
    p = Pen(60, 28)
    p.box(0, 9, 59, 13, WOOD_L)
    p.box(0, 13, 59, 26, WHITE)
    p.fill(1, 24, 58, 25, SHADE)
    for x in (14, 44):
        p.fill(x, 15, x, 23, SHADE)
    cross(p, 29, 18, GREEN, 3)
    cross(p, 29, 19, GREEN, 3)
    book(p, 8, 3, 16)
    p.box(42, 2, 47, 9, GREEN_L)
    p.fill(43, 0, 43, 2, RED)
    p.fill(45, 0, 45, 2, WOOD_D)
    p.fill(0, 27, 59, 27, SHADOW)
    return p.img


def table():
    """The table for looking things up: the big book open on it, two more in a pile, a magnifying glass."""
    p = Pen(58, 23)
    p.box(0, 10, 57, 13, WOOD_L)
    p.fill(1, 14, 56, 15, WOOD_D)
    p.box(2, 14, 5, 21, WOOD)
    p.box(52, 14, 55, 21, WOOD)
    book(p, 17, 3, 24)
    p.box(3, 6, 13, 9, (120, 80, 110, 255))
    p.box(4, 3, 12, 6, GREEN)
    p.d.ellipse((46, 4, 51, 9), fill=(206, 230, 236, 255), outline=INK)
    p.dots(INK, (52, 9), (53, 10))
    p.fill(0, 22, 57, 22, SHADOW)
    return p.img


def cabinet():
    """The medicine cabinet: bottles and boxes behind glass above, rows of small labelled drawers below."""
    p = Pen(48, 50)
    p.box(0, 0, 47, 48, WOOD)
    p.fill(1, 1, 46, 2, WOOD_L)
    p.box(3, 4, 44, 22, (188, 214, 216, 255))
    p.fill(4, 13, 43, 13, WOOD_D)
    p.fill(23, 5, 24, 21, WOOD_D)
    colours = [(196, 120, 70, 255), WHITE, GREEN, (92, 126, 176, 255), RED, (226, 186, 96, 255)]
    for row, y in enumerate((12, 21)):
        for i, x in enumerate((6, 11, 16, 27, 32, 38)):
            c = colours[(i * 2 + row * 3) % 6]
            tall = 5 if (i + row) % 2 else 3
            p.fill(x, y - tall, x + 2, y, c)
            p.dots(WHITE if c != WHITE else RED, (x + 1, y - 1))
            if tall == 5:
                p.dots(INK, (x + 1, y - tall - 1))
    for r in range(3):
        for c in range(4):
            x, y = 3 + c * 11, 25 + r * 7
            p.box(x, y, x + 9, y + 6, WOOD_L)
            p.fill(x + 3, y + 2, x + 6, y + 3, PAPER)
            p.dots(WOOD_D, (x + 4, y + 5), (x + 5, y + 5))
    p.fill(0, 49, 47, 49, SHADOW)
    return p.img


def couch():
    """The couch with its paper sheet and pillow, and beside it the meter for blood pressure on its stand, the cuff hanging."""
    p = Pen(59, 28)
    p.box(0, 13, 40, 19, GREEN)
    p.fill(1, 14, 39, 14, GREEN_L)
    p.fill(12, 13, 28, 18, WHITE)
    p.fill(12, 18, 28, 18, SHADE)
    p.box(1, 9, 10, 14, WHITE)
    p.fill(2, 13, 9, 13, SHADE)
    for x in (3, 35):
        p.box(x, 19, x + 2, 26, STEEL)
    # The meter: a dial on a pole with three feet.
    p.box(44, 0, 56, 11, WHITE)
    p.d.ellipse((47, 2, 53, 8), fill=PAPER, outline=GREEN_D)
    p.dots(RED, (50, 5), (51, 4))
    p.fill(47, 10, 53, 10, GREEN)
    p.fill(50, 12, 50, 24, STEEL_D)
    p.box(45, 14, 48, 19, (76, 96, 140, 255))
    p.dots(STEEL_D, (49, 13), (48, 13))
    p.fill(46, 25, 54, 25, STEEL_D)
    p.dots(STEEL_D, (45, 26), (55, 26))
    p.fill(0, 27, 40, 27, SHADOW)
    p.fill(45, 27, 55, 27, SHADOW)
    return p.img


def chart():
    """The chart of the body on the wall, a figure with its heart, lungs and bones marked."""
    p = Pen(26, 34)
    p.box(0, 1, 25, 32, PAPER)
    p.fill(0, 0, 25, 1, WOOD_D)
    p.fill(0, 32, 25, 33, WOOD_D)
    p.fill(11, 4, 14, 8, SKIN)
    p.fill(12, 9, 13, 9, SKIN_D)
    p.fill(9, 10, 16, 18, SKIN)
    p.fill(6, 10, 8, 11, SKIN)
    p.fill(17, 10, 19, 11, SKIN)
    p.fill(6, 12, 7, 18, SKIN_D)
    p.fill(18, 12, 19, 18, SKIN_D)
    p.fill(10, 19, 11, 28, SKIN)
    p.fill(14, 19, 15, 28, SKIN)
    p.fill(10, 11, 11, 13, (150, 170, 206, 255))
    p.fill(14, 11, 15, 13, (150, 170, 206, 255))
    p.dots(RED, (12, 12), (13, 12), (12, 13), (13, 13), (13, 14))
    p.dots(WHITE, (12, 16), (13, 16), (12, 18), (13, 18))
    for y in (6, 13, 22):
        p.fill(21, y, 23, y, LINE)
        p.fill(2, y + 2, 4, y + 2, LINE)
    return p.img


def wallbook():
    """The notebook of visits, hung on its nail by a string, a pencil beside it."""
    p = Pen(16, 22)
    p.dots(INK, (7, 0), (8, 0))
    p.dots(WOOD_D, (6, 1), (9, 1), (5, 2), (10, 2), (4, 3), (11, 3))
    p.box(1, 4, 13, 20, GREEN)
    p.fill(2, 5, 3, 19, GREEN_D)
    p.fill(5, 7, 11, 11, PAPER)
    cross(p, 8, 9, RED, 1)
    p.fill(15, 6, 15, 15, (226, 186, 96, 255))
    p.dots(INK, (15, 16))
    return p.img


CHART_AT, BOOK_AT = (136, 14), (238, 23)


def room():
    img = load('post-room')
    books = load('bookshop-room')
    # The sorting rack goes: clean wall and floor from beside it, a tile's width at a time.
    for x in range(124, 176, 16):
        img.paste(img.crop((176, 16, 192, 48)), (x, 16))
        img.paste(img.crop((176, 48, 192, 64)), (x, 48))
    img.paste(books.crop((92, 14, 121, 38)), (92, 14))
    px = img.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            window = y < 40 and (14 <= x < 44 or 50 <= x < 80 or 91 <= x < 122 or 195 <= x < 225)
            door = 286 <= x < 306 and y < 48 or y >= 176 or y >= 168 and 150 <= x < 170
            if window or door or y < 21:
                continue
            if y >= 48:
                # The floor: pale tiles, a breath of green in the darker ones.
                v = (r + g + b) / 3
                t = 168 + (v - 120) * 0.42
                px[x, y] = (round(t * 0.965), round(t * 1.03), round(t * 1.0), a)
            elif g > r + 14:
                # The lower wall, a lighter green than the post office's.
                px[x, y] = (min(255, r + 44), min(255, g + 38), min(255, b + 36), a)
    img.alpha_composite(chart(), CHART_AT)
    img.alpha_composite(wallbook(), BOOK_AT)
    return img


def pieces(name='clinic', own=None):
    """The furniture on one sheet with where each piece stands; plants, lamp and chairs as the post office has them."""
    data = json.loads((OUT / 'pieces.json').read_text(encoding='utf8'))
    post, sheet = data['post'], load('post-pieces')
    own = own or {'table': (table(), 122, 102, 10), 'shelf': (cabinet(), 6, 156, 14), 'counter': (counter(), 216, 96, 8), 'workbench': (couch(), 124, 158, 10)}
    rows, images, sy, floor = [], [], 0, load(f'{name}-room')
    for p in post['pieces']:
        if p['name'] in own:
            img, x, base, foot = own[p['name']]
            box = {'x': x, 'y': base - img.height, 'w': img.width, 'h': img.height}
            # A shadow is baked with the floor it falls on, as pieces.py cuts them: every pixel is there or not.
            under = floor.crop((x, box['y'], x + img.width, base))
            solid = Image.alpha_composite(under, img)
            img.paste(solid, (0, 0), img.getchannel('A').point(lambda a: 255 if a else 0))
        else:
            img = sheet.crop((0, p['sy'], p['w'], p['sy'] + p['h']))
            box, base, foot = {k: p[k] for k in 'xywh'}, p['base'], p['foot']
        rows.append({'name': p['name'], **box, 'sy': sy, 'base': base, 'foot': foot})
        images.append((img, sy))
        sy += img.height
    out = Image.new('RGBA', (max(i.width for i, _ in images), sy), (0, 0, 0, 0))
    for img, y in images:
        out.paste(img, (0, y))
    out.save(OUT / f'{name}-pieces.png')
    # What lies over a piece (a growth picture, a festival, the weather) goes just above the highest it touches.
    on = {}
    for file in sorted(OUT.glob('*.png')):
        if not file.name.startswith(('grow-', 'decor-', 'weather-', 'season-')):
            continue
        over = Image.open(file).convert('RGBA').getchannel('A')
        if over.size != (W, H):
            continue
        for row, (img, _y) in zip(rows, images):
            part = over.crop((row['x'], row['y'], row['x'] + row['w'], row['y'] + row['h'])).load()
            a = img.getchannel('A').load()
            if any(part[x, y] and a[x, y] for x in range(row['w']) for y in range(row['h'])):
                on[file.stem] = round(max(on.get(file.stem, 0), row['base'] + 0.1), 1)
    data[name] = {**post, 'pieces': rows, 'on': on}
    (OUT / 'pieces.json').write_text(json.dumps(data, indent=1) + '\n', encoding='utf8')


def recolour(img):
    """Xiaozhe's colours to the clinic's: the yellow top to green under a white coat, the hair to nearly black. Outlines stay."""
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            if not a:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if 0.08 < h < 0.16 and s > 0.55:
                k = 0.45 + v * 0.55
                px[x, y] = (round(GREEN[0] * k), round(GREEN[1] * k), round(GREEN[2] * k), a)
            elif h < 0.25 and s < 0.3 and 0.3 < v < 0.62:
                px[x, y] = (round(r * 0.55), round(g * 0.5), round(b * 0.56), a)
    return img


def person(name='clinician', like='xiaozhe', face=6, row=12, paint=recolour):
    """The person in the room: a stand-in made from somebody else's sheet in other colours, until it is written who it is."""
    paint(load(like)).save(OUT / f'{name}.png')
    # The faces on the cards: a row under the others (portraits.py), that person's in the same colours.
    ui = OUT.parent / 'ui/portraits.png'
    faces = Image.open(ui).convert('RGBA')
    out = Image.new('RGBA', (faces.width, max(faces.height, (row + 1) * 16)), (0, 0, 0, 0))
    out.paste(faces, (0, 0))
    out.paste(paint(faces.crop((0, face * 16, faces.width, (face + 1) * 16))), (0, row * 16))
    out.save(ui)


FRONT_X, LONGER = 800, 928


def clinic_sign():
    sign = Pen(17, 17)
    sign.d.ellipse((0, 0, 16, 16), fill=WHITE, outline=INK)
    for y in (7, 8, 9):
        cross(sign, 8, y, GREEN, 5)
    sign.fill(7, 3, 9, 13, GREEN)
    return sign.img


def street(name='clinic', front=FRONT_X, longer=LONGER, wall=(238, 244, 236), trim=GREEN, sign=None, bank=None):
    """The river street made longer by a stretch of its own bank, and one more shop on it: the bookshop's stone front in
    other colours, with a sign of its own over the door. `bank`: where the bare bank is taken from."""
    data = json.loads((OUT / 'river.json').read_text(encoding='utf8'))
    if data['width'] >= longer:
        return
    old, more = data['width'], longer - data['width']
    bank = old - more if bank is None else bank
    shop = next(f for f in data['fronts'] if f['id'] == 'bookshop')
    fronts = load('river-fronts')
    own = fronts.crop((shop['x'], 0, shop['x'] + shop['w'], data['kerb']))
    px = own.load()
    for y in range(own.height):
        for x in range(own.width):
            r, g, b, a = px[x, y]
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if a and 0.5 < h < 0.68 and 0.2 < s < 0.6 and 0.4 < v < 0.66:
                # The painted wall, and the plinth under the window.
                k = 0.62 + v * 0.55
                px[x, y] = tuple(round(c * k) for c in wall) + (a,)
            elif a and v > 0.25 and h < 0.14 and s >= 0.28:
                k = 0.4 + v * 0.7
                px[x, y] = tuple(min(255, round(c * k)) for c in trim[:3]) + (a,)
    over = sign or clinic_sign()
    own.alpha_composite(over, (shop['w'] // 2 - over.width // 2, shop['top'] - 4))
    for strip in ('river-street', 'river-fronts', 'river-props'):
        img = load(strip)
        out = Image.new('RGBA', (longer, img.height), (0, 0, 0, 0))
        out.paste(img, (0, 0))
        if strip == 'river-street':
            out.paste(img.crop((bank, 0, bank + more, img.height)), (old, 0))
            # The roofs and the shaded alleys that stand behind and beside a front, as the bookshop has them.
            out.paste(img.crop((shop['x'] - 8, 0, shop['x'] + shop['w'] + 8, data['kerb'])), (front - 8, 0))
        if strip == 'river-fronts':
            out.alpha_composite(own, (front, 0))
        out.save(OUT / f'{strip}.png')
    data['width'] = longer
    data['fronts'].append({'id': name, 'x': front, 'w': shop['w'], 'door': front + shop['door'] - shop['x'], 'top': shop['top']})
    (OUT / 'river.json').write_text(json.dumps(data, indent=1) + '\n', encoding='utf8')


def finished(name):
    """The room with everything standing in it, as pieces.py's finished pictures are."""
    img, sheet = load(f'{name}-room'), load(f'{name}-pieces')
    for p in sorted(json.loads((OUT / 'pieces.json').read_text(encoding='utf8'))[name]['pieces'], key=lambda p: p['base']):
        img.alpha_composite(sheet.crop((0, p['sy'], p['w'], p['sy'] + p['h'])), (p['x'], p['y']))
    img.save(OUT / f'{name}.png')


if __name__ == '__main__':
    room().save(OUT / 'clinic-room.png')
    pieces()
    finished('clinic')
    person()
    street()
