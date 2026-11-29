"""Draw the pressed flowers for the town record's page (plan-2.0.md J40), from the bouquet's sprigs.

Each kind's open sprig in assets/sprites/bouquet.png (scripts/art/bouquet.py) is pressed flat: its colours faded
towards the paper and a little greyed, its darkest outline softened, laid on a small slip of paper with a strip of tape
across the top. One frame to a kind, side by side, in the order bouquet.json lists them.

Writes assets/sprites/pressed.png and assets/sprites/pressed.json (each kind's frame: x, y, w, h), read by
app/renderer/ui/chronicle.ts.
Run: py -3.12 scripts/art/pressed.py (after bouquet.py)
"""
import colorsys
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SPRITES = ROOT / 'assets/sprites'
W, H = 13, 20

PAPER = (240, 230, 206, 255)
PAPER_EDGE = (214, 200, 170, 255)
TAPE = (226, 218, 196, 200)
FADE = 0.42  # how far each colour goes towards the paper
GREY = 0.55  # how much of its colour it keeps


def pressed_colour(rgba):
    r, g, b, a = rgba
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    r, g, b = (round(c * 255) for c in colorsys.hls_to_rgb(h, l, s * GREY))
    r, g, b = (round(c + (p - c) * FADE) for c, p in zip((r, g, b), PAPER[:3]))
    return (r, g, b, 255)


def slip(sprig):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    px = img.load()
    for x in range(W):
        for y in range(1, H):
            edge = x in (0, W - 1) or y in (1, H - 1)
            px[x, y] = PAPER_EDGE if edge else PAPER
    # The sprig, flattened, in the middle of the slip.
    ox, oy = (W - sprig.width) // 2, H - sprig.height - 3
    sp = sprig.load()
    for x in range(sprig.width):
        for y in range(sprig.height):
            if sp[x, y][3] > 0:
                px[ox + x, oy + y] = pressed_colour(sp[x, y])
    # A strip of tape across the top holding it down.
    for x in range(3, W - 3):
        for y in (0, 1, 2):
            base = px[x, y]
            px[x, y] = TAPE if base[3] == 0 else tuple(round(b + (t - b) * 0.6) for b, t in zip(base[:3], TAPE[:3])) + (255,)
    return img


def main():
    sheet = Image.open(SPRITES / 'bouquet.png').convert('RGBA')
    frames = json.loads((SPRITES / 'bouquet.json').read_text(encoding='utf-8'))['frames']
    kinds = [k[len('sprig-'):-len('-open')] for k in frames if k.startswith('sprig-') and k.endswith('-open')]
    out = Image.new('RGBA', (W * len(kinds), H), (0, 0, 0, 0))
    where = {}
    for i, kind in enumerate(kinds):
        x, y, w, h = frames[f'sprig-{kind}-open']
        out.paste(slip(sheet.crop((x, y, x + w, y + h))), (i * W, 0))
        where[kind] = [i * W, 0, W, H]
    out.save(SPRITES / 'pressed.png')
    (SPRITES / 'pressed.json').write_text(json.dumps({'frames': where}, indent=2) + '\n', encoding='utf-8')
    print('wrote', SPRITES / 'pressed.png', len(kinds), 'kinds')


if __name__ == '__main__':
    main()
