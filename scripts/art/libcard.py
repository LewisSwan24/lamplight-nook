"""Draw the bookshop's library card (plan-2.0.md J41), by hand: a kraft card with ruled lines, slipped into a small
paper pocket, the shop's round stamp in red over one corner.

Writes assets/sprites/library-card.png, 40 by 26, shown at the top of the card view in app/renderer/ui/catalogue.ts.
Run: py -3.12 scripts/art/libcard.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/sprites'
W, H = 40, 26

KRAFT = (214, 184, 136, 255)
KRAFT_D = (170, 138, 92, 255)
RULE = (150, 120, 84, 255)
INK = (92, 70, 52, 255)
POCKET = (236, 226, 204, 255)
POCKET_D = (196, 182, 156, 255)
STAMP = (176, 58, 48, 220)


def card():
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # The card, standing up out of the pocket and leaning a little right.
    d.rectangle((6, 0, 33, 22), fill=KRAFT, outline=KRAFT_D)
    d.line((8, 3, 20, 3), fill=INK)
    for y in (7, 10, 13, 16, 19):
        d.line((8, y, 31, y), fill=RULE)
    # A column rule for the dates.
    d.line((24, 6, 24, 21), fill=RULE)
    # Two lines written in, short strokes of ink.
    d.line((9, 6, 18, 6), fill=INK)
    d.line((26, 6, 30, 6), fill=INK)
    d.line((9, 9, 16, 9), fill=INK)
    d.line((26, 9, 29, 9), fill=INK)
    # The pocket over the bottom of the card, with its flap's edge.
    d.rectangle((2, 13, 37, 25), fill=POCKET, outline=POCKET_D)
    d.line((3, 15, 36, 15), fill=POCKET_D)
    # The shop's round stamp on the pocket, a little crooked.
    d.ellipse((27, 16, 35, 24), outline=STAMP)
    d.line((29, 20, 33, 19), fill=STAMP)
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    card().save(OUT / 'library-card.png')
    print('wrote', OUT / 'library-card.png')


if __name__ == '__main__':
    main()
