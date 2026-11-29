"""Draw the low stool the book club sits on round the bookshop's reading table (plan-2.0.md J39), by hand.

A round wooden seat seen from a little above, three legs under it and a rung between them, in the reading table's wood.

Writes assets/sprites/club-stool.png, 12 by 10, read by app/renderer/game/CafeScene.ts; where the four stand is
app/renderer/game/bookclub.ts (CLUB_SEATS).
Run: py -3.12 scripts/art/clubstool.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/sprites'
W, H = 12, 10

WOOD_L = (176, 124, 78, 255)
WOOD = (140, 96, 58, 255)
WOOD_D = (96, 64, 38, 255)
SHADOW = (40, 28, 20, 90)


def stool():
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Its shadow on the floor, under the legs.
    d.line((2, 9, 9, 9), fill=SHADOW)
    # Three legs, the back one between the front two, and a rung across.
    d.line((2, 4, 1, 8), fill=WOOD_D)
    d.line((9, 4, 10, 8), fill=WOOD_D)
    d.line((6, 4, 6, 7), fill=WOOD)
    d.line((2, 6, 9, 6), fill=WOOD)
    # The seat: a flat oval with its edge darker, lit from the window side.
    d.ellipse((0, 0, 11, 4), fill=WOOD, outline=WOOD_D)
    d.line((3, 1, 7, 1), fill=WOOD_L)
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    stool().save(OUT / 'club-stool.png')
    print('wrote', OUT / 'club-stool.png')


if __name__ == '__main__':
    main()
