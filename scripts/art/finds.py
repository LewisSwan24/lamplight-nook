"""Draw the small things the river leaves on the bank (plan-2.1.md K8), a 12x12 cell each, in the order of FIND_IDS in
app/shared/finds.ts. All by hand, nothing from a pack; each thing sits at the foot of its cell, in the middle.

Writes assets/sprites/finds.png. Run: py -3.12 scripts/art/finds.py
"""
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'assets' / 'sprites' / 'finds.png'
CELL = 12
C = {
    'x': (62, 44, 34), 'w': (244, 240, 226), 'b': (70, 104, 160), 'B': (122, 156, 200), 'g': (96, 160, 128), 'G': (164, 212, 184),
    's': (150, 148, 142), 'S': (196, 194, 186), 'd': (108, 106, 104), 't': (164, 122, 78), 'T': (196, 156, 106), 'D': (116, 82, 54),
    'y': (222, 182, 84), 'Y': (248, 222, 140), 'o': (206, 112, 60), 'r': (190, 64, 54), 'c': (196, 226, 236), 'C': (150, 196, 214),
}
THINGS = {
    # A piece of a blue and white bowl.
    'shard': ['.xxxxx..', 'xbbbbbx.', 'xwwbwwwx', 'xwbwbwx.', '.xwwbx..', '..xxx...'],
    # Green glass the water has worn round.
    'glass': ['..xxxx..', '.xGGggx.', 'xGGgggx.', 'xGggggx.', '.xgggx..', '..xxx...'],
    # A grey stone with a white ring all the way round.
    'ring': ['..xxxx..', '.xsswsx.', 'xssswssx', 'xsswsssx', '.xwsssx.', '..xxxx..'],
    # A river snail's empty shell.
    'snail': ['...xx...', '..xTTx..', '.xTtTTx.', '.xTTtTx.', 'xwxTTTx.', '.xxxxx..'],
    # A brass button off a uniform.
    'button': ['.xxxxx.', 'xYYyyyx', 'xYyyyyx', 'xyxyxyx', 'xyyyyyx', '.xxxxx.'],
    # An egret's feather.
    'feather': ['.......xx.', '.....xxwx.', '...xxwwwx.', '.xxwwswx..', 'xwwswwx...', 'xxsxxx....', 'x.........'],
    # A branch the river has bleached.
    'driftwood': ['..x....x..', '.xSx..xSx.', '.xSSxxSSx.', 'xSsSSSSsSx', '.xxxxxxxx.'],
    # An old iron key.
    'key': ['.xxx......', 'xdSdx.....', 'xSxSxxxxxx', 'xdSdSSSSSx', '.xxxxxdxdx', '......x.x.'],
    # A glass marble with a twist of colour in it.
    'marble': ['.xxxx.', 'xcwbCx', 'xcbrCx', 'xCrbCx', '.xxxx.'],
    # A bottle's cork.
    'cork': ['.xxxxx.', 'xTTtTTx', 'xTtTTtx', '.xTTtx.', '.xtTTx.', '..xxx..'],
    # A copper coin with a square hole.
    'coin': ['.xxxxx.', 'xyYyyyx', 'xyxxxyx', 'xyx.xyx', 'xyxxxyx', 'xyyyyyx', '.xxxxx.'],
    # A bottle with a letter rolled up in it.
    'bottle': ['.........x', '.xxxxxxxTx', 'xGcccccxTx', 'xcwwwwccTx', 'xcwswwcxTx', '.xxxxxxxxx'],
    # Willow fluff caught together, in spring.
    'catkin': ['..xxx.x.', '.xwwwxwx', 'xwwSwwwx', 'xwSwwSwx', '.xwwwwx.', '..xxxx..'],
    # A paper boat, in summer.
    'boat': ['....xx....', '...xwwx...', '..xwwSwx..', 'xxxwwSwxxx', 'xwwwwwwSwx', '.xwwwwSSx.', '..xxxxxx..'],
    # An acorn, in autumn.
    'acorn': ['...x..', '.xxxx.', 'xDtDtx', 'xxxxxx', 'xTTttx', '.xTtx.', '..xx..'],
    # A leaf frozen into a piece of ice, in winter.
    'iceleaf': ['.xxxxxx.', 'xcwcccCx', 'xccoccCx', 'xcoroocx', 'xccocCCx', '.xxxxxx.'],
    # A clay whistle, washed out after rain.
    'whistle': ['....xx..', '.xxxTtx.', 'xTTTTtx.', 'xTxTTTtx', 'xtTTxTtx', '.xttttx.', '..xxxx..'],
    # A little brass bell off a festival string.
    'bell': ['..rr...', '..xx...', '.xYyx..', '.xYyx..', 'xYyyyx.', 'xxxxxx.', '..xx...'],
}


def main():
    strip = Image.new('RGBA', (CELL * len(THINGS), CELL), (0, 0, 0, 0))
    for i, (name, rows) in enumerate(THINGS.items()):
        assert len({len(r) for r in rows}) == 1 and len(rows) <= CELL, name
        x0 = i * CELL + (CELL - len(rows[0])) // 2
        y0 = CELL - len(rows)
        for y, row in enumerate(rows):
            for x, c in enumerate(row):
                if c != '.':
                    strip.putpixel((x0 + x, y0 + y), (*C[c], 255))
    strip.save(OUT, optimize=True)
    print('wrote', OUT.name, strip.size, list(THINGS))


if __name__ == '__main__':
    main()
