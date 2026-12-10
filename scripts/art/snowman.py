"""Draw the snowman on the river street (plan-2.0.md J43), all by hand, one picture for each step of building it:

  snowman-1   a big snowball rolled on the bank, a track of trodden snow behind it
  snowman-2   a smaller ball put on top for the head
  snowman-3   two bits of coal for eyes, a carrot for a nose, three coal buttons and two twig arms
  snowman-4   a red scarf round its neck, one end hanging down: done

Each picture is the same size, its feet at the bottom middle, so the game puts every step in the same place.
Writes assets/sprites/snowman.png (the steps side by side) and snowman.json (where each is on it), read by
app/renderer/game/SnowmanView.ts; where it stands is app/renderer/game/snowman.ts.
Run: py -3.12 scripts/art/snowman.py
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/sprites'

C = {
    'k': (42, 34, 51, 255),     # outline, coal
    'w': (250, 252, 255, 255),  # snow in the light
    'v': (214, 224, 238, 255),  # snow in shade
    'V': (178, 192, 214, 255),  # the deepest shade, under a ball
    'o': (236, 132, 48, 255),   # carrot
    'b': (120, 82, 50, 255),    # twig
    'r': (200, 64, 56, 255),    # scarf
    'R': (140, 40, 36, 255),    # scarf in shade
}
W, H = 22, 26

# The big ball, at the bottom of every picture: 16 wide, 12 tall, lit from the upper left.
BALL = [
    '.....kkkkkk.....',
    '...kkwwwwwvkk...',
    '..kwwwwwwwwvvk..',
    '.kwwwwwwwwwwvvk.',
    '.kwwwwwwwwwwvvk.',
    'kwwwwwwwwwwwvvVk',
    'kwwwwwwwwwwwvvVk',
    'kvwwwwwwwwwvvvVk',
    '.kvwwwwwwwvvvVk.',
    '.kvvvwwwvvvvVVk.',
    '..kkvvvvvvVVkk..',
    '....kkkkkkkk....',
]
# The head: 10 wide, 9 tall, sitting into the ball's top.
HEAD = [
    '...kkkk...',
    '.kkwwwvkk.',
    'kwwwwwwvvk',
    'kwwwwwwwvk',
    'kwwwwwwwvk',
    'kwwwwwwvVk',
    '.kvwwwvVk.',
    '..kkkkkk..',
]


def put(img, art, left, top):
    for y, row in enumerate(art):
        for x, ch in enumerate(row):
            if ch != '.':
                img.putpixel((left + x, top + y), C[ch])


def step(n):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ball_top = H - len(BALL)
    put(img, BALL, 3, ball_top)
    if n == 1:
        # A track of trodden snow off to the left, where it was rolled from.
        for x in range(0, 5):
            img.putpixel((x, H - 1), C['v'])
        return img
    head_top = ball_top - len(HEAD) + 2
    put(img, HEAD, 6, head_top)
    if n >= 3:
        eye_y = head_top + 2
        for x in (9, 12):
            img.putpixel((x, eye_y), C['k'])
        # The carrot pokes out to the right of the middle.
        for x in range(11, 16):
            img.putpixel((x, eye_y + 2), C['o'])
        img.putpixel((11, eye_y + 1), C['o'])
        for y in (ball_top + 3, ball_top + 6, ball_top + 9):
            img.putpixel((11, y), C['k'])
        # Twig arms, out and up from the sides of the ball, a little fork at each end.
        for i in range(4):
            img.putpixel((3 - i, ball_top + 3 - i), C['b'])
            img.putpixel((18 + i, ball_top + 3 - i), C['b'])
        for x, y in ((0, ball_top - 1), (2, ball_top), (21, ball_top - 1), (19, ball_top)):
            img.putpixel((x, y), C['b'])
    if n >= 4:
        # The scarf round the neck, where the head sits on the ball, and one end hanging down the front.
        neck = head_top + len(HEAD) - 2
        for x in range(7, 16):
            img.putpixel((x, neck), C['r'])
            img.putpixel((x, neck + 1), C['R'] if x > 12 else C['r'])
        for y in range(neck + 2, neck + 6):
            img.putpixel((14, y), C['r'])
            img.putpixel((15, y), C['R'])
        img.putpixel((14, neck + 6), C['R'])
    return img


def main():
    sheet = Image.new('RGBA', ((W + 1) * 4, H), (0, 0, 0, 0))
    frames = {}
    for n in range(1, 5):
        pic = step(n)
        box = pic.getbbox()
        x = (n - 1) * (W + 1)
        sheet.alpha_composite(pic, (x, 0))
        # The step's own height, from its top to its feet, for the tests; the frame keeps the whole picture's width.
        frames[f'snowman-{n}'] = [x, box[1], W, H - box[1]]
    sheet.save(OUT / 'snowman.png')
    (OUT / 'snowman.json').write_text(json.dumps({'frames': frames}, indent=1) + '\n', encoding='utf-8')
    print('wrote snowman.png and snowman.json')


if __name__ == '__main__':
    main()
