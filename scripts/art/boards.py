"""Draw the little blackboards outside the river street's two shops (plan-2.0.md J36), by hand: no pack has these.

  0  the flower shop's: an A-frame chalkboard with a few chalked lines and a chalk flower in the corner
  1  the bookshop's: the same, with a chalk book

Writes assets/sprites/river-boards.png, two 14 by 18 frames side by side, read by app/renderer/game/StreetScene.ts;
where they stand is app/renderer/game/boards.ts.
Run: py -3.12 scripts/art/boards.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/sprites'
W, H = 14, 18

WOOD = (120, 82, 50, 255)
WOOD_DARK = (84, 56, 34, 255)
SLATE = (46, 58, 54, 255)
CHALK = (226, 228, 218, 255)
CHALK_DIM = (160, 168, 160, 255)
PINK = (236, 170, 190, 255)
YELLOW = (240, 214, 120, 255)


def board(picture):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # The legs, splayed out under the board, and the hinge on top.
    d.line((2, 12, 1, 17), fill=WOOD_DARK)
    d.line((11, 12, 12, 17), fill=WOOD_DARK)
    d.line((6, 0, 7, 0), fill=WOOD_DARK)
    # The frame and the slate in it.
    d.rectangle((1, 1, 12, 13), fill=WOOD)
    d.rectangle((2, 2, 11, 12), fill=SLATE)
    d.line((1, 13, 12, 13), fill=WOOD_DARK)
    # A heading and two lines of writing, chalked.
    d.line((3, 3, 8, 3), fill=CHALK)
    d.line((3, 5, 10, 5), fill=CHALK_DIM)
    d.line((3, 7, 7, 7), fill=CHALK_DIM)
    picture(d)
    return img


def flower(d):
    """A chalk flower low in the corner: four pink petals round a yellow middle, on a stem."""
    for p in [(8, 8), (10, 8), (9, 7), (9, 9)]:
        d.point(p, fill=PINK)
    d.point((9, 8), fill=YELLOW)
    d.line((9, 10, 9, 11), fill=CHALK_DIM)


def book(d):
    """A chalk book lying open: two pages either side of the spine."""
    d.line((5, 10, 7, 9), fill=CHALK)
    d.line((7, 9, 9, 10), fill=CHALK)
    d.line((5, 11, 7, 10), fill=CHALK_DIM)
    d.line((7, 10, 9, 11), fill=CHALK_DIM)
    d.line((7, 9, 7, 11), fill=CHALK)


def main():
    sheet = Image.new('RGBA', (W * 2, H), (0, 0, 0, 0))
    sheet.alpha_composite(board(flower), (0, 0))
    sheet.alpha_composite(board(book), (W, 0))
    sheet.save(OUT / 'river-boards.png')
    print('wrote river-boards.png')


if __name__ == '__main__':
    main()
