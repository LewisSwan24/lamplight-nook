"""The river shops' animals (plan-2.0.md J27), drawn here: the packs have no hedgehog and no tortoise.

hedgehog.png: Burr, who comes into the flower shop at dusk. 16x16 frames in one row, facing left, feet on the bottom
row: walking (4), eating with the nose down (2), curling up (half, ball, half).
tortoise.png: Folio, the bookshop's old tortoise. 16x16 frames in one row, facing left: walking (4), tucked into the
shell (1), peeking out (half, all the way), and asleep for the winter in a box of straw (1).
The game flips them to face right. Frame numbers match PET_FRAMES in app/renderer/game/shoppets.ts.
Run: py -3.12 scripts/art/riverpets.py
"""
from PIL import Image

import scene

# Burr's spines dark to the tips, face, belly, nose and eye, feet.
SPINE_D, SPINE, SPINE_L = (78, 56, 42, 255), (128, 94, 66, 255), (196, 166, 124, 255)
FACE, BELLY, DARK, FOOT = (226, 200, 164, 255), (196, 168, 134, 255), (40, 30, 28, 255), (120, 82, 62, 255)
# Folio's shell, its plates and rim, and the skin.
SHELL_D, SHELL, SHELL_L = (84, 70, 44, 255), (140, 112, 64, 255), (176, 148, 90, 255)
SKIN, SKIN_D = (138, 146, 96, 255), (100, 108, 70, 255)
WOOD, WOOD_D, STRAW, STRAW_D = (150, 104, 64, 255), (104, 70, 44, 255), (224, 196, 110, 255), (190, 160, 80, 255)


def blank():
    return Image.new('RGBA', (16, 16))


def dome(px, cx, cy, rx, ry, colour, bottom):
    """Fill the top half of an ellipse, down to row `bottom`, with colour(x, y, edge)."""
    for y in range(16):
        for x in range(16):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d <= 1 and y <= bottom:
                edge = ((x - cx) / rx) ** 2 + ((y - 1 - cy) / ry) ** 2 > 1
                px[x, y] = colour(x, y, edge)


def spines(x, y, edge):
    # Slanted rows of spines, pointing back.
    return SPINE_L if edge else (SPINE_D if (x + 2 * y) % 3 == 0 else SPINE)


def hedgehog(feet, nose_down=False, bob=0):
    img = blank()
    px = img.load()
    dome(px, 9.5, 12 + bob, 5.6, 4.2, spines, 12 + bob)
    for x in range(5, 14):
        px[x, 13 + bob] = BELLY
    # The snout, pointing left, lower when it is eating.
    d = 1 if nose_down else 0
    for x, y in [(3, 11), (4, 11), (5, 11), (2, 12), (3, 12), (4, 12), (5, 12), (3, 13), (4, 13), (5, 13)]:
        px[x, y + d + bob] = FACE
    px[1, 12 + d + bob] = DARK
    px[4, 11 + d + bob] = DARK
    for x in feet:
        px[x, 14 + bob] = FOOT
        px[x, 15] = FOOT
    return img


def ball(r):
    img = blank()
    px = img.load()
    dome(px, 8, 15 - r, r, r, spines, 15)
    return img


def tortoise(legs=(), head=0, bob=0):
    """head: 0 tucked in, 1 half out, 2 all the way out."""
    img = blank()
    px = img.load()
    plates = lambda x, y, edge: SHELL_L if edge else (SHELL if (x // 3 + y // 2) % 2 else SHELL_D)
    dome(px, 9, 12 + bob, 5.5, 4.0, plates, 12 + bob)
    for x in range(4, 15):
        px[x, 13 + bob] = SHELL_D  # the rim
    if head:
        out = 3 - head  # how far left the head reaches
        for x in range(out, 5):
            px[x, 12 + bob] = SKIN
        px[out, 11 + bob], px[out + 1, 11 + bob] = SKIN, SKIN
        px[out, 11 + bob] = DARK if head == 2 else SKIN_D  # the eye
    for x in legs:
        px[x, 14 + bob] = SKIN
        px[x, 15] = SKIN_D
    return img


def straw_box():
    img = tortoise(head=0, bob=-1)
    px = img.load()
    for y in range(11, 16):
        for x in range(1, 16):
            px[x, y] = WOOD_D if y in (11, 15) or x in (1, 15) else WOOD
    for x in range(2, 15):
        px[x, 10] = STRAW if x % 3 else STRAW_D
        if x % 2:
            px[x, 9] = STRAW
    return img


def build():
    walk = [[4, 7, 11, 13], [5, 7, 12, 13], [4, 8, 11, 14], [5, 8, 12, 14]]
    burr = [hedgehog(f) for f in walk]
    # Eating: the nose down to the saucer, then up a touch.
    burr += [hedgehog([5, 7, 11, 13], nose_down=True), hedgehog([5, 7, 11, 13])]
    burr += [ball(4.6), ball(4.0), ball(4.6)]
    sheet = Image.new('RGBA', (16 * len(burr), 16))
    for i, f in enumerate(burr):
        sheet.alpha_composite(f, (i * 16, 0))
    sheet.save(scene.OUT / 'hedgehog.png')

    steps = [(5, 12), (6, 13), (5, 13), (6, 12)]
    folio = [tortoise(legs=s, head=2) for s in steps]
    folio += [tortoise(legs=(6, 12), head=0), tortoise(legs=(6, 12), head=1), tortoise(legs=(6, 12), head=2), straw_box()]
    sheet = Image.new('RGBA', (16 * len(folio), 16))
    for i, f in enumerate(folio):
        sheet.alpha_composite(f, (i * 16, 0))
    sheet.save(scene.OUT / 'tortoise.png')


if __name__ == '__main__':
    build()
    print('built hedgehog.png, tortoise.png')
