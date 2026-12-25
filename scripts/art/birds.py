"""Draw the birds that come to the two streets (plan-2.1.md K9), four frames each in a row: standing, head down, and two of
flying; a row for each, in the order of BIRD_IDS in app/shared/birds.ts. All by hand, nothing from a pack.

Most share a small bird's shape and take their own colours on it, with a crest, a mask or a long tail laid over it; the
egret and the owl have shapes of their own.

Writes assets/sprites/birds.png. Run: py -3.12 scripts/art/birds.py
"""
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'assets' / 'sprites' / 'birds.png'
W, H = 18, 16

# h head, e eye, c cheek and throat, b beak, a back, w wing, v belly, t tail, l legs
SMALL = [
    ['.......hhh..', '......hhheh.', '......hcccbb', '..aaaaacccc.', '.aawwwwaccc.', 'ttawwwwwccv.', 'tt.awwwvvv..', '.....vvvv...', '......l.l...', '......l.l...'],
    ['............', '............', '............', '...aaaaa....', '.aaawwwwaa..', 'ttawwwwwwhh.', 'tt.awwwvvheh', '.....vvvvccb', '......l.l..b', '......l.l...'],
    ['...ww.......', '...www......', '...wwww.hh..', '.taaaaahheh.', 'ttaaaaaaccbb', '.t.vvvvvvc..', '....vvvv....', '............', '............', '............'],
    ['............', '............', '........hh..', '.taaaaahheh.', 'ttaaaaaaccbb', '.t.wwwvvvc..', '...www......', '...ww.......', '............', '............'],
]
EGRET = [
    ['.........ww...', '........wwewbb', '........ww....', '.........w....', '.........ww...', '..........w...', '.........ww...', '...wwwwwww....', '..wwwwwwww....', '.wwswwwww.....', 'ww.sswww......', '.....l.l......', '.....l.l......', '.....l.l......', '.....l.l......', '.....y.y......'],
    ['..............', '..............', '..............', '..............', '..............', '......ww......', '.....w..ww....', '...wwwwww.w...', '..wwwwwwwwww..', '.wwswwwww.ew..', 'ww.sswww...b..', '.....l.l...b..', '.....l.l......', '.....l.l......', '.....l.l......', '.....y.y......'],
    ['..............', '...ww.........', '...www........', '...wwww.......', '....wwww.ww...', 'llwwwwwwwwewbb', 'lllwwwwww.....', '..............'],
    ['..............', '..............', '..............', '..............', '.........ww...', 'llwwwwwwwwewbb', 'lllwwwwww.....', '...wwww.......', '...www........', '...ww.........'],
]
OWL = [
    ['.aaaaaaa.', 'aaaaaaaaa', 'acccaccca', 'aceccceca', 'accccbcca', 'aavcccvaa', 'awvvtvvwa', 'awvtvtvwa', 'awvvtvvwa', '.awvvvwa.', '..ttttt..', '...l.l...'],
    ['.........', '.aaaaaaa.', 'aaaaaaaaa', 'acccaccca', 'accccccca', 'accccbcca', 'awvcccvwa', 'awvtvtvwa', 'awvvtvvwa', '.awvvvwa.', '..ttttt..', '...l.l...'],
    ['aa.........aa', 'aaaa.....aaaa', '.aaaaaaaaaaa.', '..aacccccaa..', '...cecccec...', '...cccbccc...', '....vvtvv....', '.....ttt.....'],
    ['.............', '.............', '..aaaaaaaaa..', '.aaacccccaaa.', 'aaacecccecaaa', 'aa.cccbccc.aa', '....vvtvv....', '.....ttt.....'],
]
EYE = (30, 26, 28)
GREY = (120, 112, 104)


def small(h, c, a, w, v, t, b=(70, 62, 58), l=(150, 110, 84), e=EYE, over=()):
    return SMALL, {'h': h, 'c': c, 'a': a, 'w': w, 'v': v, 't': t, 'b': b, 'l': l, 'e': e}, over


WHITE = (244, 242, 236)
# `over`: (frame, x, y, colour) laid on after, on the bird's own grid; x or y may be off to the left or above.
BIRDS = {
    'sparrow': small((142, 86, 58), (228, 216, 198), (152, 108, 74), (118, 80, 54), (212, 198, 178), (118, 80, 54), over=[(0, 7, 2, (60, 46, 42)), (0, 8, 3, (60, 46, 42)), (1, 9, 7, (60, 46, 42))]),
    'magpie': small((30, 34, 48), (30, 34, 48), (34, 40, 58), (72, 106, 160), WHITE, (44, 70, 104), l=(40, 40, 46), e=(230, 230, 230),
                    over=[(f, x, y, (44, 70, 104)) for f, y in ((0, 6), (1, 6), (2, 4), (3, 4)) for x in (-1, -2, -3)] + [(0, 5, 4, WHITE), (0, 4, 4, WHITE), (1, 5, 4, WHITE)]),
    'dove': small((196, 178, 176), (206, 184, 178), (164, 140, 124), (146, 122, 106), (212, 190, 182), (108, 92, 84), l=(196, 92, 84), e=(214, 120, 60),
                  over=[(0, 7, 3, (40, 38, 42)), (0, 7, 4, WHITE), (1, 8, 5, (40, 38, 42)), (2, 6, 3, (40, 38, 42)), (0, -1, 6, (108, 92, 84)), (1, -1, 6, (108, 92, 84))]),
    'bulbul': small((40, 40, 42), (232, 230, 222), (134, 140, 112), (150, 158, 96), (226, 224, 214), (118, 124, 80), l=(60, 56, 56),
                    over=[(0, 6, 1, WHITE), (0, 6, 2, WHITE), (0, 7, 1, WHITE), (1, 9, 5, WHITE), (2, 8, 2, WHITE), (3, 8, 2, WHITE)]),
    'blackbird': small((38, 36, 40), (42, 40, 44), (34, 32, 36), (46, 44, 48), (42, 40, 44), (28, 26, 30), b=(232, 158, 52), l=(80, 60, 50), e=(232, 178, 72)),
    'wagtail': small((34, 34, 38), WHITE, (112, 116, 124), (52, 54, 60), WHITE, (34, 34, 38), l=(40, 40, 44),
                     over=[(0, 9, 0, WHITE), (0, 9, 3, (34, 34, 38)), (0, 8, 4, (34, 34, 38))] + [(f, x, y, (34, 34, 38)) for f, y in ((0, 6), (1, 6), (2, 4), (3, 4)) for x in (-1, -2)]),
    'swallow': small((36, 48, 92), (176, 74, 48), (34, 46, 88), (44, 54, 84), (240, 230, 214), (30, 38, 70), l=(60, 50, 50),
                     over=[(f, x, y, (30, 38, 70)) for f, x, y in ((0, -1, 5), (0, -2, 4), (0, -1, 7), (0, -2, 8), (1, -1, 5), (1, -2, 4), (1, -1, 7), (2, -1, 3), (2, -1, 5), (3, -1, 3), (3, -1, 5))]),
    'egret': (EGRET, {'w': WHITE, 's': (210, 212, 214), 'e': EYE, 'b': (48, 46, 50), 'l': (52, 52, 56), 'y': (226, 190, 72)}, ()),
    'kingfisher': small((44, 128, 172), (240, 226, 200), (52, 150, 196), (36, 108, 156), (222, 128, 64), (40, 116, 168), b=(48, 44, 48), l=(206, 86, 60),
                        over=[(0, 12, 2, (48, 44, 48)), (0, 13, 2, (48, 44, 48)), (1, 11, 9, (48, 44, 48)), (2, 12, 4, (48, 44, 48)), (3, 12, 4, (48, 44, 48)), (0, 8, 2, (222, 128, 64)), (0, 1, 5, None), (0, 0, 5, None), (0, 0, 6, None)]),
    'tit': small((32, 34, 40), WHITE, (120, 136, 100), (86, 106, 128), (238, 234, 214), (60, 76, 96), l=(76, 82, 96),
                 over=[(0, 9, 4, (32, 34, 40)), (0, 9, 5, (32, 34, 40)), (0, 8, 6, (32, 34, 40)), (0, 4, 5, WHITE), (0, 5, 5, WHITE), (1, 8, 6, (32, 34, 40))]),
    'hoopoe': small((214, 146, 100), (214, 146, 100), (206, 138, 96), (44, 40, 44), (226, 178, 146), (40, 38, 42), b=(60, 52, 50), l=(110, 100, 96),
                    over=[(0, 6, 0, (214, 146, 100)), (0, 5, -1, (214, 146, 100)), (0, 4, -1, (40, 38, 42)), (0, 5, 0, (214, 146, 100)), (0, 7, -1, (214, 146, 100)), (0, 6, -2, (40, 38, 42)), (0, 12, 3, (60, 52, 50)),
                          (0, 4, 4, WHITE), (0, 5, 5, WHITE), (0, 3, 5, WHITE), (1, 5, 4, WHITE), (1, 6, 5, WHITE), (1, 4, 5, WHITE), (1, 11, 9, (60, 52, 50)), (2, 4, 1, WHITE), (2, 5, 2, WHITE), (3, 4, 6, WHITE)]),
    'bluetail': small((58, 104, 160), WHITE, (58, 104, 160), (64, 82, 112), (238, 236, 228), (52, 112, 176), l=(60, 56, 60),
                      over=[(0, 7, 6, (226, 142, 66)), (0, 8, 6, (226, 142, 66)), (0, 6, 7, (226, 142, 66)), (1, 7, 6, (226, 142, 66)), (1, 6, 7, (226, 142, 66)), (2, 5, 5, (226, 142, 66))]),
    'waxwing': small((190, 142, 122), (190, 142, 122), (166, 132, 122), (86, 80, 88), (192, 168, 158), (74, 70, 78), l=(60, 56, 58),
                     over=[(0, 9, 2, (36, 32, 36)), (0, 7, -1, (190, 142, 122)), (0, 6, 0, (190, 142, 122)), (0, 6, -1, (190, 142, 122)), (0, 0, 5, (236, 196, 76)), (0, 0, 6, (236, 196, 76)), (0, 4, 6, (204, 60, 52)), (0, 5, 6, (204, 60, 52)),
                           (1, 0, 5, (236, 196, 76)), (1, 0, 6, (236, 196, 76)), (2, 0, 4, (236, 196, 76)), (3, 0, 4, (236, 196, 76))]),
    'owl': (OWL, {'a': (124, 96, 72), 'c': (216, 200, 172), 'e': (238, 190, 66), 'b': (206, 176, 96), 'v': (206, 188, 158), 'w': (102, 78, 58), 't': (112, 86, 64), 'l': (206, 176, 110)}, ()),
}


def main():
    sheet = Image.new('RGBA', (W * 4, H * len(BIRDS)), (0, 0, 0, 0))
    for r, (name, (frames, colours, over)) in enumerate(BIRDS.items()):
        for f, rows in enumerate(frames):
            width = len(rows[0])
            assert all(len(x) == width for x in rows), (name, f)
            x0 = f * W + (W - width + 1) // 2 + (1 if frames is SMALL else 0) - (0 if frames is SMALL else 1)
            y0 = r * H + H - (len(rows) if f < 2 else H - (H - len(rows)) // 2)
            for y, row in enumerate(rows):
                for x, c in enumerate(row):
                    if c != '.':
                        sheet.putpixel((x0 + x, y0 + y), (*colours[c], 255))
            for g, x, y, c in over:
                px, py = x0 + x, y0 + y
                if g == f and f * W <= px < (f + 1) * W and r * H <= py < (r + 1) * H:
                    sheet.putpixel((px, py), (*c, 255) if c else (0, 0, 0, 0))
    sheet.save(OUT, optimize=True)
    print('wrote', OUT.name, sheet.size, list(BIRDS))


if __name__ == '__main__':
    main()
