"""Draw what lives on the river in front of the river street (plan-2.0.md J5), all by hand: no pack has these.

  duck-0, duck-1   a mallard paddling, two pictures, facing right (turned round in the game to face left)
  boat             a little rowing boat with someone at the oars
  dragonboat       the dragon boat: a red hull with a gold stripe, six rowers, a drummer and the dragon's head at the bow
  raceboat-yellow  the same in yellow, and raceboat-blue in blue: the race at the dragon boat festival (plan-2.0.md J25)
  riddles          three red lanterns on a cord with a riddle slip under each, hung from the lamps at the lantern festival
  moon             the full moon rising over the bridge at mid-autumn
  mooncakes        a plate of three mooncakes, put on the bench at mid-autumn
  lantern          a pink lotus lantern on a green leaf, for the lantern festival
  moonlantern      a round paper lantern on a little float, for mid-autumn
  glint            a glint of sun on the water
  ripple-0..2      a raindrop's ring as it spreads
  ice              the thin ice over the river in the winter's snow, from the bridge to the end of the river street
  dock             a little wooden dock out over the river at the far end of the street (plan-2.0.md J15)
  angler-0, -1     the old angler sitting at the end of it, legs over the edge, the rod's tip and float bobbing
  crumbs-0..2      a handful of bread crusts afloat, fewer in each as the ducks eat them (plan-2.0.md J35)
  petal-0..2       spring's blossom petals drifting down the river (plan-2.0.md J21)
  leaf-0, -1       autumn's fallen leaves afloat, an orange one and a red-brown one
  pad-0, -1        summer's lotus leaves lying on the water, the second with a pink flower standing up
  skater-0, -1     someone skating on winter's ice in a blue coat and red scarf, pushing off one foot then the other
  kite-swallow     spring's kites from the bridge (plan-2.0.md J44): a black and white swallow, kite-carp an orange carp,
                   kite-butterfly a pink butterfly, and kite-reel the wooden reel on the bridge rail the string runs to

Writes assets/sprites/river-life.png (the pieces packed into one sheet) and river-life.json (where each is on it),
read by app/renderer/game/RiverView.ts; where they go on the water is app/renderer/game/riverlife.ts.
Run: py -3.12 scripts/art/riverlife.py
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/sprites'
_RIVER = json.loads((OUT / 'river.json').read_text(encoding='utf-8'))
# The ice reaches from where the bridge ends (its shadow lies on the water under it) to the end of the river street.
RIVER_W = _RIVER['width'] - (_RIVER['bridge']['x'] + _RIVER['bridge']['w'])
WATER_H = 180 - (152 + 4)  # town.py H, ROAD; the water starts 4 rows under the road line (river.py)

C = {
    'k': (42, 34, 51, 255), 'b': (146, 104, 66, 255), 'B': (100, 70, 44, 255), 'g': (46, 120, 78, 255),
    'y': (232, 184, 74, 255), 'w': (250, 246, 236, 255), 'r': (200, 72, 60, 255), 'R': (140, 44, 38, 255),
    'p': (230, 132, 160, 255), 'P': (250, 196, 210, 255), 'l': (255, 232, 150, 255), 'L': (236, 140, 56, 255),
    's': (236, 190, 150, 255), 'u': (72, 104, 160, 255), 'm': (170, 122, 78, 255), 'M': (108, 74, 46, 255),
    'G': (96, 160, 96, 255), 'o': (226, 176, 64, 255),
}
DUCK = [
    '......kkk..',
    '.....kgggk.',
    '.....kgkgyy',
    'kk...kwwk..',
    'kbbbbbbbbk.',
    'kbBBbbbbbk.',
    '.kkkkkkkk..',
]
# The second picture: the tail up a little and the feet pushing back under the water.
DUCK_1 = DUCK[:3] + ['.k...kwwk..', 'kkbbbbbbbk.', 'kbBBbbbbbk.', '..kkkkkkk..']
LOTUS = [
    '....l....',
    '..p.l.p..',
    '.pPplpPp.',
    'pPPpPpPPp',
    '.GGGGGGG.',
    '..GGGGG..',
]
MOON = [
    '...k...',
    '..LLL..',
    '.LlllL.',
    '.LlllL.',
    '.LlllL.',
    '..LLL..',
    '...r...',
    '.mmmmm.',
]
GLINT = ['..w..', '.www.', 'wwwww', '.www.', '..w..']
C.update({'f': (176, 64, 40, 255), 'e': (66, 132, 92, 255), 'E': (40, 96, 64, 255), 'n': (60, 84, 140, 255), 'N': (40, 56, 100, 255), 'i': (226, 236, 244, 255)})
PETALS = [['pP.', 'PPp'], ['.P', 'Pp'], ['PP.', '.pP']]
LEAVES = [['.LL.', 'LLoL', '.L..'], ['ff.', 'fRf', '.f.']]
PAD = ['..eeeee..', '.eEeeeee.', 'eeeee.eee', '.eeeeeee.']
PAD_FLOWER = ['....p....', '...pPp...', '...pPp...', '....G....', '..eeGee..', '.eEeeeee.', 'eeeee.eee', '.eeeeeee.']
# Leaning into the glide, facing right; in the first picture the left foot pushes back, in the second the right.
SKATER_TOP = [
    '...rrr...',
    '...sss...',
    '...sks...',
    '..rrrr...',
    '..nnnnr..',
    '.snnnn...',
    '..nnnns..',
    '..nnnn...',
    '..NNNN...',
]
SKATER = [
    SKATER_TOP + ['..N..N...', '.N...N...', 'N....N...', 'ii...ii..'],
    SKATER_TOP + ['...NN....', '...N.N...', '...N..N..', '..ii..ii.'],
]


# Spring's kites from the bridge (plan-2.0.md J44): a swallow, a carp and a butterfly, and the reel on the rail.
KITE_SWALLOW = [
    '.......k.......',
    '......kwk......',
    'kk...kwrwk...kk',
    'kwkk.kwwwk.kkwk',
    '.kwwkkkwkkkwwk.',
    '..kwwwwwwwwwk..',
    '...kkwwrwwkk...',
    '.....kwwwk.....',
    '.....kwkwk.....',
    '....kwk.kwk....',
    '....kk...kk....',
]
KITE_CARP = [
    '....k....',
    '...kLk...',
    '..kLLLk..',
    '.kwkLkwk.',
    '.kLLLLLk.',
    'kLLoLoLLk',
    'kLoLoLoLk',
    'kLLoLoLLk',
    '.kLLLLLk.',
    '..kLLLk..',
    '...kLk...',
    '..kLkLk..',
    '.kLk.kLk.',
    '.kk...kk.',
]
KITE_BUTTERFLY = [
    '.....k...k.....',
    '......k.k......',
    '.kkkk..k..kkkk.',
    'kpPPpk.k.kpPPpk',
    'kPpyPpkkkpPyPpk',
    'kpPPPpkkkpPPPpk',
    '.kpppkkkkkpppk.',
    '..kPpkkkkkpPk..',
    '.kPPpk.k.kpPPk.',
    '.kpppk.k.kpppk.',
    '..kkk.....kkk..',
]
KITE_REEL = [
    '.kkkkk.',
    'kbBBBbk',
    '.kmmmk.',
    '.kmmmk.',
    'kbBBBbk',
    '.kkkkk.',
]

def rows(art):
    assert len({len(r) for r in art}) == 1, art
    img = Image.new('RGBA', (len(art[0]), len(art)), (0, 0, 0, 0))
    for y, row in enumerate(art):
        for x, c in enumerate(row):
            if c != '.':
                img.putpixel((x, y), C[c])
    return img


def boat():
    img = Image.new('RGBA', (28, 12), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.polygon([(1, 6), (26, 6), (22, 11), (5, 11)], fill=C['m'], outline=C['M'])
    d.line((2, 7, 25, 7), fill=C['M'])
    # The rower, facing the stern, and the oars dipping on this side.
    d.rectangle((12, 0, 14, 2), fill=C['s'])
    d.line((12, 0, 14, 0), fill=C['B'])
    d.rectangle((11, 3, 15, 6), fill=C['u'])
    d.line((10, 4, 3, 11), fill=C['M'])
    d.line((16, 4, 23, 11), fill=C['M'])
    return img


def dragon_boat(hull=C['r'], dark=C['R'], shirts=(C['r'], C['y'])):
    img = Image.new('RGBA', (64, 14), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.polygon([(3, 8), (57, 8), (53, 13), (8, 13)], fill=hull, outline=dark)
    d.line((5, 10, 55, 10), fill=C['o'])
    # The dragon's tail curling up at the stern, its neck and head at the bow.
    d.line((3, 8, 1, 4), fill=C['g'])
    d.point((2, 3), fill=C['g'])
    d.line((56, 8, 59, 3), fill=C['g'], width=2)
    d.rectangle((58, 1, 63, 4), fill=C['g'])
    d.point((61, 2), fill=C['r'])
    d.line((60, 0, 62, 0), fill=C['o'])
    d.line((62, 4, 63, 5), fill=C['y'])
    # Six rowers in red and gold, paddles in the water; the drummer at the back.
    for i, x in enumerate(range(13, 50, 7)):
        d.rectangle((x - 1, 2, x + 1, 3), fill=C['s'])
        d.point((x, 2), fill=C['k'])
        d.rectangle((x - 1, 4, x + 1, 7), fill=shirts[i % 2])
        d.line((x - 1, 6, x - 4, 12), fill=C['M'])
    d.ellipse((5, 3, 9, 7), fill=dark, outline=C['k'])
    return img


# The race at the dragon boat festival (plan-2.0.md J25): the red boat above, and a yellow and a blue one beside it.
YELLOW_BOAT = dict(hull=C['y'], dark=(168, 116, 36, 255), shirts=(C['y'], C['w']))
BLUE_BOAT = dict(hull=C['u'], dark=(40, 60, 108, 255), shirts=(C['u'], C['w']))


def riddles():
    """Three red lanterns on a cord under a lamp's arm at the lantern festival, a riddle on a white slip under each."""
    img = Image.new('RGBA', (24, 17), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.line((0, 0, 23, 0), fill=C['k'])
    for x in (3, 11, 19):
        d.line((x, 1, x, 2), fill=C['k'])
        d.ellipse((x - 3, 3, x + 3, 9), fill=C['r'], outline=C['R'])
        d.line((x - 1, 3, x + 1, 3), fill=C['o'])
        d.line((x - 1, 9, x + 1, 9), fill=C['o'])
        d.point((x - 1, 5), fill=C['l'])
        d.rectangle((x - 1, 11, x + 1, 16), fill=C['w'])
        d.line((x, 10, x, 10), fill=C['k'])
        d.point((x, 13), fill=C['k'])
    return img


def moon():
    """The full moon at mid-autumn, pale gold with a few soft marks."""
    img = Image.new('RGBA', (20, 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((0, 0, 19, 19), fill=(250, 236, 190, 255), outline=(232, 210, 150, 255))
    for (x, y, r) in ((6, 7, 2), (12, 11, 3), (8, 14, 1), (14, 5, 1)):
        d.ellipse((x - r, y - r, x + r, y + r), fill=(236, 218, 166, 255))
    return img


def mooncakes():
    """A plate of three mooncakes on the bench, the patterned tops golden brown."""
    img = Image.new('RGBA', (16, 7), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((0, 3, 15, 6), fill=C['w'], outline=(200, 196, 186, 255))
    for x in (3, 8, 12):
        d.rectangle((x - 2, 1, x + 2, 4), fill=C['L'], outline=C['M'])
        d.point((x, 2), fill=C['o'])
    return img


def dock():
    """Planks from the river's stone edge out over the water, their front edge and two posts down into it."""
    img = Image.new('RGBA', (40, 30), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle((5, 23, 7, 29), fill=C['B'])
    d.rectangle((32, 23, 34, 29), fill=C['B'])
    d.rectangle((4, 0, 35, 19), fill=C['m'], outline=C['M'])
    for y in range(3, 19, 4):
        d.line((5, y, 34, y), fill=C['M'])
    for x, y in ((11, 1), (27, 5), (17, 9), (30, 13), (8, 17)):
        d.point((x, y), fill=C['B'])
    d.rectangle((4, 20, 35, 22), fill=C['B'])
    d.line((4, 20, 35, 20), fill=C['M'])
    return img


def angler(bob):
    """The old angler at the end of the dock, facing the river and us: a straw hat, a green jacket, legs over the
    edge, the rod held out to the left, its line down into the water and a red float on it. `bob`: the tip dipped."""
    img = Image.new('RGBA', (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    tip = 1 + 2 * bob
    d.line((1, tip, 1, 22), fill=(214, 220, 226, 190))
    d.rectangle((0, 17 + bob, 2, 17 + bob), fill=C['r'])
    d.point((1, 16 + bob), fill=C['w'])
    d.line((12, 11, 1, tip), fill=C['M'])
    d.rectangle((15, 14, 16, 20), fill=C['B'])
    d.rectangle((19, 14, 20, 20), fill=C['B'])
    d.rectangle((15, 21, 16, 22), fill=C['k'])
    d.rectangle((19, 21, 20, 22), fill=C['k'])
    d.rectangle((14, 7, 21, 13), fill=C['g'])
    d.line((17, 7, 17, 13), fill=(34, 92, 60, 255))
    d.line((14, 8, 12, 11), fill=C['g'])
    d.point((12, 11), fill=C['s'])
    d.point((13, 11), fill=C['s'])
    d.rectangle((15, 3, 20, 6), fill=C['s'])
    d.point((16, 4), fill=C['k'])
    d.point((19, 4), fill=C['k'])
    d.line((16, 6, 19, 6), fill=(220, 220, 220, 255))
    d.rectangle((15, 0, 20, 1), fill=C['o'])
    d.line((13, 2, 22, 2), fill=C['o'])
    d.line((15, 1, 20, 1), fill=C['L'])
    return img


def ripple(w, h):
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(img).ellipse((0, 0, w - 1, h - 1), outline=(200, 222, 236, 210))
    return img


# Where each bit of crust floats in a handful, the ones eaten last first: the left end of each, on a 14 by 4 picture.
CRUMBS = [(6, 2), (2, 3), (10, 3), (3, 1), (9, 1), (0, 2), (12, 2)]


def crumbs(n):
    """`n` bits of crust on the water, each two pixels long, golden brown with a darker crust end."""
    img = Image.new('RGBA', (14, 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for x, y in CRUMBS[:n]:
        d.point((x, y), fill=(230, 182, 108, 255))
        d.point((x + 1, y), fill=(176, 118, 56, 255))
    return img


def ice():
    """Pale ice from bank to bank, a lighter line along its edge, cracks and a few drifts of snow on it."""
    img = Image.new('RGBA', (RIVER_W, WATER_H), (214, 230, 240, 238))
    d = ImageDraw.Draw(img)
    d.line((0, 0, RIVER_W, 0), fill=(240, 248, 252, 255))
    d.line((0, 1, RIVER_W, 1), fill=(190, 212, 228, 240))
    seed = 7
    for x in range(10, RIVER_W - 10, 37):
        seed = (seed * 1103515245 + 12345) & 0x7FFFFFFF
        y = 4 + seed % (WATER_H - 8)
        ln = 6 + (seed >> 8) % 10
        d.line((x, y, x + ln, y + (1 if seed & 256 else -1)), fill=(170, 196, 216, 255))
        d.line((x + ln // 2, y, x + ln // 2 + 2, y + 3), fill=(170, 196, 216, 255))
        if seed % 3 == 0:
            d.ellipse((x + 12, y - 1, x + 22, y + 2), fill=(246, 250, 252, 255))
    return img


def main():
    pieces = [
        ('duck-0', rows(DUCK)), ('duck-1', rows(DUCK_1)), ('boat', boat()), ('dragonboat', dragon_boat()),
        ('raceboat-yellow', dragon_boat(**YELLOW_BOAT)), ('raceboat-blue', dragon_boat(**BLUE_BOAT)),
        ('riddles', riddles()), ('moon', moon()), ('mooncakes', mooncakes()),
        ('lantern', rows(LOTUS)), ('moonlantern', rows(MOON)), ('glint', rows(GLINT)),
        ('ripple-0', ripple(5, 2)), ('ripple-1', ripple(9, 3)), ('ripple-2', ripple(13, 4)),
        ('dock', dock()), ('angler-0', angler(0)), ('angler-1', angler(1)),
        ('crumbs-0', crumbs(7)), ('crumbs-1', crumbs(4)), ('crumbs-2', crumbs(2)),
        *((f'petal-{i}', rows(p)) for i, p in enumerate(PETALS)), *((f'leaf-{i}', rows(p)) for i, p in enumerate(LEAVES)),
        ('pad-0', rows(PAD)), ('pad-1', rows(PAD_FLOWER)), ('skater-0', rows(SKATER[0])), ('skater-1', rows(SKATER[1])),
        ('kite-swallow', rows(KITE_SWALLOW)), ('kite-carp', rows(KITE_CARP)), ('kite-butterfly', rows(KITE_BUTTERFLY)),
        ('kite-reel', rows(KITE_REEL)),
    ]
    row_h = max(p.height for _, p in pieces)
    width = max(RIVER_W, sum(p.width + 1 for _, p in pieces))
    sheet = Image.new('RGBA', (width, row_h + 1 + WATER_H), (0, 0, 0, 0))
    frames, x = {}, 0
    for name, p in pieces:
        sheet.alpha_composite(p, (x, 0))
        frames[name] = [x, 0, p.width, p.height]
        x += p.width + 1
    sheet.alpha_composite(ice(), (0, row_h + 1))
    frames['ice'] = [0, row_h + 1, RIVER_W, WATER_H]
    sheet.save(OUT / 'river-life.png')
    (OUT / 'river-life.json').write_text(json.dumps({'frames': frames}, indent=1) + '\n', encoding='utf-8')
    print('wrote river-life.png and river-life.json')


if __name__ == '__main__':
    main()
