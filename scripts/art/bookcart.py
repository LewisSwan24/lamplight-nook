"""Draw Uncle Page's book cart for his Wednesday round (plan-2.0.md J37), by hand: no pack has one.

  0, 1  the cart going out, a few books in it, the wheel turning
  2, 3  the cart piled up on the way home, the wheel turning

Facing right, the handles to the left where he pushes; turned round in the game going the other way. Writes
assets/sprites/book-cart.png, four 22 by 14 frames side by side, read by app/renderer/game/StreetScene.ts; where he
goes is app/renderer/game/bookround.ts.
Run: py -3.12 scripts/art/bookcart.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/sprites'
W, H = 22, 14

WOOD = (150, 104, 62, 255)
WOOD_LIGHT = (184, 136, 86, 255)
WOOD_DARK = (96, 64, 38, 255)
IRON = (70, 70, 78, 255)
HUB = (150, 150, 158, 255)
SPINES = [(168, 64, 56, 255), (64, 96, 150, 255), (86, 130, 76, 255), (196, 160, 84, 255), (120, 80, 130, 255), (220, 210, 190, 255)]


def cart(full, turn):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # What is in it, behind the near side.
    if full:
        for i, x in enumerate(range(5, 19, 2)):
            d.rectangle((x, 3, x + 1, 6), fill=SPINES[i % len(SPINES)])
        for i, (x0, x1, y) in enumerate([(6, 11, 2), (12, 17, 2), (8, 14, 1), (9, 13, 0)]):
            d.line((x0, y, x1, y), fill=SPINES[(i + 2) % len(SPINES)])
    else:
        for i, x in enumerate([6, 9, 13]):
            d.rectangle((x, 4, x + 1, 6), fill=SPINES[i])
    # The box, its top rail lighter, the handles out to the left, the leg it rests on.
    d.rectangle((3, 6, 19, 10), fill=WOOD)
    d.line((3, 6, 19, 6), fill=WOOD_LIGHT)
    d.line((3, 10, 19, 10), fill=WOOD_DARK)
    d.line((8, 7, 8, 9), fill=WOOD_DARK)
    d.line((14, 7, 14, 9), fill=WOOD_DARK)
    d.line((0, 4, 3, 7), fill=WOOD_DARK)
    d.line((5, 11, 5, 13), fill=WOOD_DARK)
    # The wheel, its spokes a quarter turn apart in the two pictures.
    d.ellipse((13, 8, 19, 13), outline=IRON)
    if turn:
        d.line((14, 9, 18, 12), fill=IRON)
        d.line((14, 12, 18, 9), fill=IRON)
    else:
        d.line((16, 8, 16, 13), fill=IRON)
        d.line((13, 10, 19, 10), fill=IRON)
    d.point((16, 10), fill=HUB)
    return img


def main():
    sheet = Image.new('RGBA', (W * 4, H), (0, 0, 0, 0))
    for i, (full, turn) in enumerate([(False, 0), (False, 1), (True, 0), (True, 1)]):
        sheet.alpha_composite(cart(full, turn), (i * W, 0))
    sheet.save(OUT / 'book-cart.png')
    print('wrote book-cart.png')


if __name__ == '__main__':
    main()
