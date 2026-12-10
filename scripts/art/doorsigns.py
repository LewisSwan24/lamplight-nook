"""Draw the little signs on a post by each shop's door (plan-2.0.md J18), by hand: no pack has these.

  0  open: a warm plaque with a sun on it
  1  lunch: the same plaque with a steaming bowl
  2  closed: a night-blue plaque with a crescent moon
  3  rest: a grey plaque with a sleepy Z, for the day off

Pictures, not words, so the one sheet serves both languages. Writes assets/sprites/door-signs.png, four 10 by 16
frames side by side, read by app/renderer/game/StreetScene.ts; where they stand is app/renderer/game/doorsigns.ts.
Run: py -3.12 scripts/art/doorsigns.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/sprites'
W, H = 10, 16

WOOD = (120, 82, 50, 255)
WOOD_DARK = (84, 56, 34, 255)
CREAM = (242, 222, 168, 255)
SUN = (236, 150, 48, 255)
BOWL = (176, 92, 60, 255)
STEAM = (255, 255, 255, 255)
NIGHT = (52, 62, 104, 255)
MOON = (246, 228, 150, 255)
GREY = (150, 152, 160, 255)
SLEEP = (240, 240, 246, 255)


def sign(picture):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # The post and its foot on the pavement.
    d.line((4, 9, 4, 15), fill=WOOD_DARK)
    d.line((5, 9, 5, 14), fill=WOOD)
    d.line((2, 15, 7, 15), fill=WOOD_DARK)
    # The plaque, framed in dark wood.
    face = {'open': CREAM, 'lunch': CREAM, 'closed': NIGHT, 'rest': GREY}[picture]
    d.rectangle((0, 0, 9, 9), fill=WOOD_DARK)
    d.rectangle((1, 1, 8, 8), fill=face)
    if picture == 'open':
        d.rectangle((4, 4, 5, 5), fill=SUN)
        for p in [(4, 2), (5, 2), (4, 7), (5, 7), (2, 4), (2, 5), (7, 4), (7, 5)]:
            d.point(p, fill=SUN)
    elif picture == 'lunch':
        d.line((2, 5, 7, 5), fill=BOWL)
        d.line((3, 6, 6, 6), fill=BOWL)
        d.point((3, 3), fill=BOWL)
        d.point((4, 2), fill=BOWL)
        d.point((5, 3), fill=BOWL)
        d.point((6, 2), fill=BOWL)
    elif picture == 'closed':
        d.ellipse((2, 2, 7, 7), fill=MOON)
        d.ellipse((4, 1, 8, 6), fill=NIGHT)
    else:
        d.line((2, 2, 6, 2), fill=SLEEP)
        for p in [(5, 3), (4, 4), (3, 5)]:
            d.point(p, fill=SLEEP)
        d.line((2, 6, 6, 6), fill=SLEEP)
        d.point((7, 1), fill=SLEEP)
        d.point((7, 7), fill=SLEEP)
    return img


def main():
    sheet = Image.new('RGBA', (W * 4, H), (0, 0, 0, 0))
    for i, picture in enumerate(['open', 'lunch', 'closed', 'rest']):
        sheet.alpha_composite(sign(picture), (i * W, 0))
    sheet.save(OUT / 'door-signs.png')
    print('wrote door-signs.png')


if __name__ == '__main__':
    main()
