"""Draw the guestbook lying open on the home shop's counter (plan-2.0.md J47), by hand.

An open book seen from a little above: a dark red cloth cover, two cream pages with a few lines of handwriting on them,
the spine down the middle and a pen lying across the right-hand page.

Writes assets/sprites/guestbook.png, 14 by 8, read by app/renderer/game/HomeGuestbook.ts; where it lies is
app/renderer/game/layout.ts (GUESTBOOK_AT).
Run: py -3.12 scripts/art/guestbook.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/sprites'
W, H = 14, 8

COVER = (128, 44, 40, 255)
COVER_D = (86, 28, 28, 255)
PAGE = (246, 236, 212, 255)
PAGE_D = (214, 198, 168, 255)
INK = (70, 60, 90, 255)
PEN = (40, 40, 48, 255)
PEN_TIP = (200, 170, 80, 255)
SHADOW = (40, 28, 20, 80)


def book():
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Its shadow on the counter, and the cover showing round the pages.
    d.line((1, 7, 13, 7), fill=SHADOW)
    d.rectangle((0, 1, 13, 6), fill=COVER, outline=COVER_D)
    # Two pages, the left a shade darker toward the spine.
    d.rectangle((1, 1, 6, 5), fill=PAGE)
    d.rectangle((7, 1, 12, 5), fill=PAGE)
    d.line((6, 1, 6, 5), fill=PAGE_D)
    d.line((7, 1, 7, 5), fill=PAGE_D)
    # A few lines of writing on the left, one and a half on the right.
    for y in (2, 3, 4):
        d.line((2, y, 5 if y != 4 else 4, y), fill=INK)
    d.line((8, 2, 11, 2), fill=INK)
    d.line((8, 3, 9, 3), fill=INK)
    # The pen across the right page, its nib by the last word.
    d.line((9, 5, 13, 0), fill=PEN)
    d.point((9, 5), fill=PEN_TIP)
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    book().save(OUT / 'guestbook.png')
    print('wrote', OUT / 'guestbook.png')


if __name__ == '__main__':
    main()
