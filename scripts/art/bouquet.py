"""A bouquet of your own (plan-2.0.md J28), drawn by hand: one stem of each flower, and three vases to put them in.

  sprig-<flower>-open, sprig-<flower>-wilting
             a single stem, 7x14, its head at the top; the bottom middle is where it goes into the vase. Heads are those
             of flowers.py, so a stem looks like one from the bunch on the stand
  vase-glass, vase-jug, vase-pot
             11x9: a clear glass vase with water in it, a cream clay jug with a handle, a little blue pot
  wrapped    7x10: a bunch wrapped in paper with a ribbon, as Fern carries one to a neighbour's shop (plan-2.0.md J32)

The game puts a vase on the table and up to three stems in its neck (BOUQUET in app/shared/bouquet.ts says where).
Writes assets/sprites/bouquet.png (one row) and bouquet.json (where each is on it).
Run: py -3.12 scripts/art/bouquet.py
"""
import json

from PIL import Image

import flowers as F

SW, SH = 7, 14  # a stem
VW, VH = 11, 9  # a vase
GLASS, GLASS_D, GLASS_HI = (196, 222, 232, 255), (132, 164, 182, 255), (244, 250, 252, 255)
WATER = (164, 206, 228, 255)
CLAY, CLAY_D, CLAY_BAND = (236, 222, 192, 255), (176, 150, 116, 255), (166, 92, 62, 255)
POT, POT_D, POT_HI = (78, 116, 178, 255), (44, 72, 124, 255), (136, 176, 222, 255)


def sprig(flower, stage):
    name, look, petal, edge, centre = flower
    p = F.Pen(SW, SH)
    wilting = stage == 'wilting'
    stem = F.STEM_D if wilting else F.STEM
    if wilting:
        petal, edge = F.faded(petal), F.faded(edge)
    if look == 'branch':
        # A short twig with flowers along it.
        twig = [(3, 13), (3, 9), (2, 6), (2, 3), (1, 1)]
        for (x0, y0), (x1, y1) in zip(twig, twig[1:]):
            p.line(x0, y0, x1, y1, F.BRANCH)
        p.line(3, 9, 5, 5, F.BRANCH_D)
        for i, (x, y) in enumerate([(2, 2), (3, 5), (1, 7), (5, 5), (4, 8)]):
            if wilting and i % 2:
                continue
            p.dot(x, y + (1 if wilting else 0), petal)
            if not wilting:
                p.dot(x + 1, y, edge if i % 2 else petal)
        return p.img
    hx, hy = (4, 5) if wilting else (3, 3)
    p.line(3, 13, 3, 7, stem)
    p.line(3, 7, hx, hy + 2, stem)
    p.dot(2, 10, F.LEAF)
    p.dot(1, 9, F.LEAF_D)
    p.dot(4, 8, F.LEAF)
    if look == 'spray':
        for i, (x, y) in enumerate([(1, 2), (3, 1), (5, 2), (2, 4), (4, 3), (6, 4), (3, 5), (1, 5)]):
            p.dot(x, y + (1 if wilting and i % 2 else 0), petal if i % 3 else edge)
        p.line(3, 7, 2, 4, F.STEM_D)
        p.line(3, 7, 5, 3, F.STEM_D)
        return p.img
    F.head(p, look, hx, hy, petal, edge, centre, 'open')
    if wilting:
        p.dot(hx + 1, hy + 2, F.faded(petal))  # a petal about to drop
    return p.img


def vase(kind):
    p = F.Pen(VW, VH)
    if kind == 'glass':
        # Straight-sided and clear: the outline, water in the lower half, the stems showing through it.
        p.fill(2, 0, 8, VH - 1, GLASS)
        p.fill(2, 4, 8, VH - 2, WATER)
        for y in range(VH):
            p.dot(2, y, GLASS_D)
            p.dot(8, y, GLASS_D)
        p.fill(2, VH - 1, 8, VH - 1, GLASS_D)
        p.line(5, 0, 5, VH - 2, F.STEM_D)
        p.line(4, 2, 4, VH - 3, F.STEM)
        p.dot(3, 1, GLASS_HI)
        p.dot(3, 2, GLASS_HI)
    elif kind == 'jug':
        # A round clay jug, a brown band round it and a handle on the right.
        p.fill(3, 0, 7, 0, CLAY_D)
        p.fill(2, 1, 8, VH - 2, CLAY)
        p.fill(1, 3, 9, VH - 3, CLAY)
        p.fill(1, 4, 9, 4, CLAY_BAND)
        for y in range(1, VH - 1):
            p.dot(1 if 3 <= y <= VH - 3 else 2, y, CLAY_D)
            p.dot(9 if 3 <= y <= VH - 3 else 8, y, CLAY_D)
        p.fill(3, VH - 1, 7, VH - 1, CLAY_D)
        p.dot(10, 2, CLAY_D)
        p.dot(10, 3, CLAY_D)
        p.dot(10, 5, CLAY_D)
        p.dot(10, 6, CLAY_D)
        p.dot(10, 4, CLAY_D)
    else:
        # Small and squat, like the stand's vases.
        p.fill(3, 2, 7, 2, POT_D)
        p.fill(2, 3, 8, VH - 2, POT)
        p.fill(1, 4, 9, VH - 2, POT)
        for y in range(3, VH - 1):
            p.dot(1 if y >= 4 else 2, y, POT_D)
            p.dot(9 if y >= 4 else 8, y, POT_D)
        p.fill(2, VH - 1, 8, VH - 1, POT_D)
        p.dot(3, 4, POT_HI)
        p.dot(3, 5, POT_HI)
    return p.img


def wrapped():
    # A cone of paper, wide at the top and tied at the bottom, three blooms and a leaf showing over its edge.
    p = F.Pen(7, 10)
    for y in range(3, 10):
        half = max(0, (9 - y) // 2)
        p.fill(3 - half, y, 3 + half, y, F.PAPER)
        p.dot(3 - half, y, F.PAPER_D)
        p.dot(3 + half, y, F.PAPER_D)
    p.fill(2, 7, 4, 7, CLAY_BAND)
    p.dot(0, 2, F.LEAF)
    p.dot(6, 2, F.LEAF_D)
    for x, y, c in [(1, 1, (226, 92, 112, 255)), (3, 0, (250, 246, 236, 255)), (5, 1, (244, 196, 64, 255)), (2, 2, (196, 64, 92, 255)), (4, 2, (226, 92, 112, 255))]:
        p.dot(x, y, c)
    return p.img


def main():
    pieces = []
    for flower in F.FLOWERS:
        for stage in ('open', 'wilting'):
            pieces.append((f'sprig-{flower[0]}-{stage}', sprig(flower, stage)))
    for kind in ('glass', 'jug', 'pot'):
        pieces.append((f'vase-{kind}', vase(kind)))
    pieces.append(('wrapped', wrapped()))
    sheet = Image.new('RGBA', (sum(im.width for _, im in pieces), max(im.height for _, im in pieces)))
    frames, x = {}, 0
    for name, im in pieces:
        sheet.alpha_composite(im, (x, 0))
        frames[name] = [x, 0, im.width, im.height]
        x += im.width
    sheet.save(F.OUT / 'bouquet.png')
    (F.OUT / 'bouquet.json').write_text(json.dumps({'frames': frames}, indent=1) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
    print('built bouquet.png, bouquet.json')
