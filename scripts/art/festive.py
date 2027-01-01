"""The festivals and the seasons in the clinic, the school and the counting house: rooms-decor.png, a row per room and a column
for each festival and then each season, each frame a whole room (docs/clinic.md).

Their walls are taken: a board, a book on its nail, a clock with its cards, and every one of them can be clicked. So nothing
festive hangs over them. What hangs goes on the narrow strip right of the third window, a small card of the room's own under it;
what stands goes on a little side table by the armchair, which has the season's vase on it the rest of the year; the tree
or the pumpkins stand in the corner by the lamp, as in the other shops. tests/festive.test.ts holds them clear of all there is to click.
The library's pieces (the tree, the stocking, the pumpkins) are lifted from the post office's row of shops-decor.png
(decor.py); the rest is drawn by hand. Also writes what lies over what, and what walkers go round, into pieces.json.
Run: py -3.12 scripts/art/festive.py (after decor.py, clinic.py, school.py and counting.py)
"""
import json

from PIL import Image

import decor as d

ROOMS = ['clinic', 'school', 'countinghouse']
SEASONS = ['spring', 'summer', 'autumn', 'winter']
HANG, CARD = (225, 14), (225, 33)
STAND = (238, 151)  # the side table's top left; what stands on it ends a row above
CORNER = (288, 139)
SIDE_TABLE = ['xxxxxxxxxxxxxx', 'xEEEEEEEEEEEEx', 'xxxxxxxxxxxxxx', '.xbx......xbx.', '.xbx......xbx.', '.xbx......xbx.', '.xbbbbbbbbbbx.', '.xbx......xbx.', '.xbx......xbx.', '.xxx......xxx.']


def framed(motif, edge, top):
    return [top] + [edge + row.replace('.', 'w') + edge for row in motif] + [edge * 11]


# A sheet under a clip, a child's drawing in crayon blue, a receipt torn along its foot.
OWN = {
    'clinic': lambda m: ['....sss....'] + framed(m, 'x', 'xxxxsssxxxx'),
    'school': lambda m: framed(m, 'u', 'uuuuuuuuuuu'),
    'countinghouse': lambda m: ['wwwwwwwwwww'] + ['w' + row.replace('.', 'w') + 'w' for row in m] + ['wwwwwwwwwww', 'w.w.w.w.w.w'],
}


def lifted(holiday, box):
    """A piece of the library's, out of the post office's frame."""
    col, row = d.HOLIDAY_ORDER.index(holiday), d.SHOPS.index('post')
    sheet = Image.open(d.OUT / 'shops-decor.png').convert('RGBA')
    x, y, r, b = box
    return sheet.crop((col * d.W + x, row * d.H + y, col * d.W + r, row * d.H + b))


def frame(room, when):
    img = Image.new('RGBA', (d.W, d.H), (0, 0, 0, 0))
    hx, hy = HANG
    sx, sy = STAND
    tx, ty = d.TABLE_PIECE
    d.draw(img, SIDE_TABLE, sx, sy)
    mid = sx + 7

    def stands(piece):
        piece = piece.crop(piece.getbbox())
        img.alpha_composite(piece, (mid - piece.width // 2, sy + 1 - piece.height))

    def drawn(rows):
        piece = Image.new('RGBA', (max(map(len, rows)), len(rows)), (0, 0, 0, 0))
        d.draw(piece, rows, 0, 0)
        return piece

    if when in SEASONS:
        stands(Image.open(d.OUT / f'season-{when}.png').convert('RGBA'))
        return img
    if when == 'halloween':
        d.draw(img, d.BAT, hx + 1, hy + 6)
        img.alpha_composite(lifted(when, (290, 154, 316, 176)), (CORNER[0] + 2, CORNER[1] + 15))
        stands(lifted(when, (tx - 2, ty - 14, tx + 8, ty + 1)))
    elif when == 'christmas':
        img.alpha_composite(lifted(when, (224, 22, 234, 37)), (hx + 1, hy + 2))
        # As in the other shops, by the lamp.
        img.alpha_composite(lifted(when, (288, 139, 318, 179)), CORNER)
        stands(lifted(when, (tx + 1, ty - 19, tx + 13, ty)))
    elif when == 'new_year':
        d.draw(img, d.LANTERN, hx + 1, hy + 4)
        d.draw(img, d.FU, 292, 22)
        # A plate of oranges for the new year.
        stands(drawn(['....L.....', '...ooo....', '..ooooo...', '.oooLooo..', 'ooooooooo.', 'xwwwwwwwwx', '.xxxxxxxx.']))
    elif when == 'lantern':
        d.draw(img, d.SMALL_LANTERN_OF('r'), hx + 2, hy + 4)
        stands(drawn(d.LOTUS))
    elif when == 'dragon_boat':
        d.draw(img, d.MUGWORT, hx + 2, hy + 2)
        stands(drawn(d.ZONGZI_PLATE))
    elif when == 'mid_autumn':
        d.draw(img, d.MOON_LANTERN, hx + 2, hy + 4)
        stands(drawn(d.MOONCAKES))
    d.draw(img, OWN[room](d.MOTIFS[when]), *CARD)
    return img


def build():
    whens = d.HOLIDAY_ORDER + SEASONS
    sheet = Image.new('RGBA', (d.W * len(whens), d.H * len(ROOMS)), (0, 0, 0, 0))
    data = json.loads((d.OUT / 'pieces.json').read_text(encoding='utf8'))
    for row, room in enumerate(ROOMS):
        pieces = Image.open(d.OUT / f'{room}-pieces.png').convert('RGBA')
        for col, when in enumerate(whens):
            img = frame(room, when)
            sheet.paste(img, (col * d.W, row * d.H))
            touched = [p['base'] for p in data[room]['pieces'] if any(
                img.getpixel((x, y))[3] and pieces.getpixel((x - p['x'], p['sy'] + y - p['y']))[3]
                for y in range(p['y'], p['y'] + p['h']) for x in range(p['x'], p['x'] + p['w']))]
            key = f"{'season' if when in SEASONS else 'decor'}-{when}"
            data[room]['on'].pop(key, None)
            if touched:
                data[room]['on'][key] = round(max(touched) + 0.1, 1)
        x, y = STAND
        data[room]['decor'] = [{'left': x, 'right': x + 14, 'top': y, 'bottom': y + 10}, {'left': 288, 'right': 318, 'top': 142, 'bottom': 178}]
    sheet.save(d.OUT / 'rooms-decor.png', optimize=True)
    (d.OUT / 'pieces.json').write_text(json.dumps(data, indent=1) + '\n', encoding='utf8')


# Where the five shops of the first street had theirs until 31 December 2026: over the telephone, and over what stands by the door.
WAS_PIECE, WAS_COUPLET = (180, 18, 194, 42), (283, 18, 286, 44)


def old_shops():
    """The finished sheet put right without the library; decor.py draws it so from now on, and then nothing is left to move."""
    path = d.OUT / 'shops-decor.png'
    sheet = Image.open(path).convert('RGBA')
    for row in range(5):
        for col, holiday in enumerate(d.HOLIDAY_ORDER):
            for (x0, y0, x1, y1), to in ((WAS_PIECE, d.SHOP_PIECE), (WAS_COUPLET, d.COUPLETS[0])):
                if holiday != 'new_year' and to == d.COUPLETS[0]:
                    continue
                box = (col * 320 + x0, row * 180 + y0, col * 320 + x1, row * 180 + y1)
                piece = sheet.crop(box)
                # The couplet's old place and its new one share a column: once moved, the first columns are empty.
                if not piece.crop((0, 0, 1, y1 - y0)).getbbox() and to == d.COUPLETS[0] or not piece.getbbox():
                    continue
                sheet.paste((0, 0, 0, 0), box)
                sheet.alpha_composite(piece, (col * 320 + to[0], row * 180 + to[1]))
    sheet.save(path)


if __name__ == '__main__':
    build()
    old_shops()
