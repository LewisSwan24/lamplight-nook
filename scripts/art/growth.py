"""What the shop gathers as commissions get done together (plan.md R2), and the icons on the works shelf.

Growth pieces come from LimeZu Modern Interiors singles (assets/vendor/, not in the repo); each becomes a
transparent 320x180 overlay laid over cafe.png by the game, like the holiday decorations (decor.py).
The works-shelf icons are drawn here by hand.
Writes assets/sprites/grow-<id>.png and assets/sprites/works.png.
Run: python3 scripts/art/growth.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SINGLES = ROOT / 'assets/vendor/1_Interiors/16x16/Theme_Sorter_Shadowless_Singles'
OUT = ROOT / 'assets/sprites'
W, H = 320, 180


def single(folder, name):
    img = Image.open(SINGLES / folder / name).convert('RGBA')
    return img.crop(img.getbbox())


ART = '7_Art_Singles_Shadowless'
LIVING = '2_Living_Room_Singles_Shadowless'
MUSIC = '6_Music_and_Sport_Shadowless'
CLASSROOM = '5_Classroom_and_Library_Singles_Shadowless'

# Drawn by hand where the pack has nothing small enough. x outline, G gold; the rest as COLORS below.
DRAWN = {
    'calendar': ['xxxxxxxxxxxx', 'xrrrrrrrrrrx', 'xrrwrrrrwrrx', 'xxxxxxxxxxxx', 'xwwwwwwwwwwx', 'xwlwlwlwlwwx',
                 'xwwwwwwwwwwx', 'xwlwlwrwlwwx', 'xwwwwwwwwwwx', 'xwlwlwlwwwwx', 'xwwwwwwwwwwx', 'xxxxxxxxxxxx'],
    'letters': ['xxxxxxxxxxxxxx', 'xoooooooooooox', 'xowwwwwoooooox', 'xowlllwoppppox', 'xowwwwwoprrpox', 'xoooooooppppox',
                'xooooyyyyyooox', 'xooooylllyooox', 'xooooyyyyyooox', 'xoooooooooooox', 'xxxxxxxxxxxxxx'],
    'album': ['xxxxxxxxxxxxxx', 'xwwwwwwxwwwwwx', 'xwuuuuwxwgggwx', 'xwuyuuwxwgsgwx', 'xwuuuuwxwgggwx', 'xwwwwwwxwwwwwx',
              'xbbbbbbxbbbbbx', 'xxxxxxxxxxxxxx'],
    'ledger': ['xxxxxxxxxxxx', 'xgggggggggwx', 'xgyyyyyyggwx', 'xgggggggggwx', 'xgggggggggwx', 'xgggggggggwx',
               'xwwwwwwwwwwx', 'xxxxxxxxxxxx'],
    'monitor': ['xxxxxxxxxxxxxx', 'xddddddddddddx', 'xdxxxxxxxxxxdx', 'xdxuuuuuuuuxdx', 'xdxuwwwuuuuxdx', 'xdxuuuuwwuuxdx',
                'xdxuwwuuuuuxdx', 'xdxxxxxxxxxxdx', 'xddddddddddddx', 'xxxxxxxxxxxxxx', '....xddddx....', '..xxxxxxxxxx..',
                '..xddddddddx..', '..xxxxxxxxxx..'],
    'books': ['..xxxxxxxxxx..', '..xrrrrrrrrx..', '..xrryyrrrwx..', '.xxxxxxxxxxxx.', '.xuuuuuuuuuux.', '.xuyyuuuuuuwx.',
              'xxxxxxxxxxxxxx', 'xggggggggggggx', 'xgggyyggggggwx', 'xxxxxxxxxxxxxx'],
    'star': ['xxxxxxxxxxxx', 'xbbbbbbbbbbx', 'xbuuuuGuuubx', 'xbuuuGGGuubx', 'xbGGGGGGGGbx', 'xbuGGGGGGubx', 'xbuuGGGGuubx',
             'xbuGGuuGGubx', 'xbGuuuuuuGbx', 'xbbbbbbbbbbx', 'xxxxxxxxxxxx'],
    'briefcase': ['....xxxxx....', '....x...x....', 'xxxxxxxxxxxxx', 'xbbbbbbbbbbbx', 'xbbbbbbbbbbbx', 'xxxxxxGxxxxxx',
                  'xbbbbbGbbbbbx', 'xbbbbbbbbbbbx', 'xbbbbbbbbbbbx', 'xxxxxxxxxxxxx'],
    'readinglamp': ['..xxxxx..', '.xgggggx.', 'xgggggggx', 'xxxxxxxxx', '...yyy...', '....x....', '....x....', '....x....',
                    '...xxx...', '.xxGGGxx.', '.xGGGGGx.', '.xxxxxxx.'],
    'postcards': ['xxxxrxxxx....', 'xuuuuuuux....', 'xuuuuuGux....', 'xgguuuggx....', 'xgggxxxxxrxxx', 'xgggxyyyyyssx',
                  'xxxxxyllllssx', '....xyyyyyyyx', '....xylllllyx', '....xxxxxxxxx'],
    # The bakery's two kinds (plan-1.6.md F1): a small menu board on a stand, chalk on green-black in a wooden frame, and
    # a fat recipe book, its spine cracked, slips of paper sticking out of it.
    'chalkboard': ['xxxxxxxxxx', 'xkkkkkkkkx', 'xkvvvvvvkx', 'xkvwwvGvkx', 'xkvvvvvvkx', 'xkvwwwvvkx', 'xkvvvvGvkx',
                   'xkvwwvvvkx', 'xkkkkkkkkx', 'xxxxxxxxxx', '.xk....kx.', '.xk....kx.', 'xk......kx'],
    'cookbook': ['....w..w....', 'xxxxwxxwxxxx', 'xrrrrrrrrrrx', 'xryyyyyyyyrx', 'xryrrrrrryrx', 'xryyyyyyyyrx',
                 'xrrrrrrrrrrx', 'xwlwlwlwlwlx', 'xxxxxxxxxxxx'],
    # The post office's two (plan-1.6.md F2): a string of greeting cards across the side window, and a pile of newsletters
    # tied with red string, left on the big table for anyone to take.
    'cardline': ['x.......................x', '.lllllllllllllllllllllll.', '.xxxxx.xxxxx.xxxxx.xxxxx.', '.xwwwx.xyyyx.xpppx.xaaax.', '.xwrwx.xygyx.xprpx.xawax.', '.xwwwx.xyyyx.xpppx.xaaax.', '.xxxxx.xxxxx.xxxxx.xxxxx.'],
    'newsletters': ['.xxxxxxxxxx.', '.xwlllwwllx.', '.xwwwwwwwwx.', 'xxxxxxxxxxxx', 'xwwwwwwwwwwx', 'xxxxxrrxxxxx'],
    # Revision cards (plan-1.8.md H1): a stack of white index cards in a red rubber band, the top one a little askew.
    'cardstack': ['..xxxxxxxx', '.xwwwwrwwx', 'xwwwwwrwwx', 'xlllllrllx', 'xxxxxxxxxx'],
    'toolbox': ['.....xxxx.....', '.....x..x.....', '..xxxxxxxxxx..', '.xrrrrrrrrrrx.', 'xxxxxxxxxxxxxx', 'xrrrrrrrrrrrrx',
                'xrrrrrlllrrrrx', 'xrrrrrrrrrrrrx', 'xrrrrrrrrrrrrx', 'xxxxxxxxxxxxxx'],
    # Past fifty (road-to-1.1.md A9). c glass, a water, f goldfish, h brass shadow, m plum, t straw shadow; the rest as COLORS.
    'chime': ['...x...', '...x...', '.xxxxx.', 'xcccccx', 'xcrcrcx', 'xcccccx', 'xxxxxxx', '.l.l.l.', '.l.l.l.', '.l.l.l.',
              '...x...', '...x...', '..xwx..', '..xwx..', '..xwx..', '..xrx..', '..xxx..'],
    'scroll': ['....x....', '...x.x...', '..x...x..', 'xkkkkkkkx', '.xyyyyyx.', '.xywwwyx.', '.xywxwyx.', '.xyxxxyx.',
               '.xywxwyx.', '.xywwwyx.', '.xywxwyx.', '.xywxxyx.', '.xywxwyx.', '.xywwwyx.', '.xyxwwyx.', '.xywxxyx.',
               '.xywwwyx.', '.xywwryx.', '.xyyyyyx.', 'xkkkkkkkx', '.x.....x.'],
    'teapot': ['......xx.....', '....xxkkxx...', 'x..xkkkkkkxx.', 'xx.xoooooox.x', '.xxoyooooox.x', '..xoyooooooxx', '..xooooooox..', '...xxxxxxx...'],
    'cushion': ['....xxxxxxxxxx....', '..xxmmmmmmmmmmxx..', 'Gxmmmmpmmmmpmmmmx.', 'xmmmmmmmmmmmmmmmmx',
                '.xmmmmpmmmmpmmmmxG', '..xxmmmmmmmmmmxx..', '....xxxxxxxxxx....'],
    'hat': ['......x......', '.....xx......', '....xxxxx....', '...xyyyyyx...', '...xyyyyyx...', '..xrrrrrrrx..',
            'xxyyyyyyyyyxx', 'xyyoyyoyyoyyx', '.xxyyyyyyyxx.', '...xxxxxxx...'],
    'plaque': [
        '..rr...........................................rr..',
        '.rrrr.........................................rrrr.',
        'xxrrxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxrrxx',
        'xkrrkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkrrkx',
        'xkkrxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxrkkx',
        'xkxnnnnnnGGnnnnnnnnnnnnnnGnnnnnnnnnnnnnnGGnnnnnnxkx',
        'xkxnnnnnGnnGnnnnnnnnnnnnGGGnnnnnnnnnnnnGnnGnnnnnxkx',
        'xkxnnnnnGnGnGGnnnnnnnnnGyyyGnnnnnnnnnGGnGnGnnnnnxkx',
        'xkxnnnnnnGnnGnnnnnnnnnnGyyyGnnnnnnnnnnGnnGnnnnnnxkx',
        'xkxnnnnnnnGGnnnnnnnnnnnnGGGnnnnnnnnnnnnGGnnnnnnnxkx',
        'xkkxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxkkx',
        'xkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkx',
        'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    ],
    'aquarium': [
        '.xxxxxxxxxxxxxxxxxxxxxxxxxxx.',
        'xcccccccccccccccccccccccccccx',
        'xcaaaaaaaaaaaaaaaaaaaaaaaaacx',
        'xcaaawaaaaaaaaaaaaaaaaaaaaacx',
        'xcaaaaaagaaaaaaaaaaawaaaaaacx',
        'xcaawaaagaaaaffaaaaaaaaaaaacx',
        'xcaaaaagaaaaffwfaaaaaawaaaacx',
        'xcaaaaagaaaaaffaaaaaaaaaaaacx',
        'xcaaaaaagaaaaaaaaaaaaffaaaacx',
        'xcaaaaaagaaaaaaaaaaafwffaaacx',
        'xcaaaaagagaaaaaaaaaaaffaaaacx',
        'xcoosooogooooosoooooooooosocx',
        'xccccccccccccccccccccccccccxx'[:29],
        'xxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
        'xkbbbbbbbbbbbbbbbbbbbbbbbbbkx',
        'xkbbbbbbbbbxGxbbbbbbbbbbbbbkx',
        'xkbbbbbbbbbbbbbbbbbbbbbbbbbkx',
        'xxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
        '.xkx.....................xkx.',
        '.xxx.....................xxx.',
    ],
    'gramophone': [
        '..xxxxxx................',
        '.xGGGGGGxx..............',
        'xGhhhhhhGGx.............',
        'xGhxxxxhhGGx............',
        'xGhxxxxxhhGGx...........',
        '.xGhhxxxhhsGGx..........',
        '..xGGhhhhssGGx..........',
        '...xxGGGsssGGx..........',
        '.....xxGGsssGx..........',
        '.......xxGssGx..........',
        '.........xGsGx..........',
        '..........xGsx..........',
        '..........xGsx..........',
        '..xxxxxxxxxGsxxxxxxx....',
        '..xkkkkkxxxxxxxkkkkx....',
        '..xkkkkxxxxrxxxxkkkx....',
        '..xkkkkkxxxxxxxkkkkx....',
        '..xxxxxxxxxxxxxxxxxx....',
        '..xbbbbbbbbbbbbbbbbxx...',
        '..xbbbbbbbbbbbbbbbbxGx..',
        '..xbbbbbbbGGbbbbbbbxx...',
        '..xbbbbbbbbbbbbbbbbx....',
        '..xkbbbbbbbbbbbbbbkx....',
        '..xxxxxxxxxxxxxxxxxx....',
        '...xkx..........xkx.....',
        '...xxx..........xxx.....',
    ],
}


def drawn(name):
    rows = DRAWN[name]
    img = Image.new('RGBA', (len(rows[0]), len(rows)), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        assert len(row) == len(rows[0]), (name, row)
        for x, c in enumerate(row):
            if c != '.':
                img.putpixel((x, y), COLORS[c])
    return img


# Growth id -> pieces: (single, top-left of its trimmed image on the canvas). Kept clear of the anchors and
# walking paths in layout.ts, and of the holiday decorations where they can be (decor.py).
def pieces_by_id():
    return {
        'painting': [(single(ART, 'Art_Singles_Shadowless_46.png'), (226, 24))],  # a little landscape between the doors
        'plant': [(single(LIVING, 'Living_Room_Singles_Shadowless_15.png'), (215, 71))],  # a pot plant at the front end of the counter, clear of Adeng's face
        'lights': [(single(LIVING, 'Living_Room_Singles_Shadowless_12.png'), (x, 18)) for x in (19, 55)],  # fairy lights over the windows
        'fruit': [(single(LIVING, 'Living_Room_Singles_Shadowless_49.png'), (166, 82))],  # a bowl of fruit on the big table
        'guitar': [(single(MUSIC, 'Music_and_Sport_Singles_Shadowless_206.png'), (246, 22))],  # Laoshi's mended guitar in the corner
        'bonsai': [(single(ART, 'Art_Singles_Shadowless_21.png'), (27, 93))],  # a bonsai on top of the bookcase
        'easel': [(single(ART, 'Art_Singles_Shadowless_38.png'), (302, 72))],  # Qingdai's easel by the front wall
        'trophy': [(single(MUSIC, 'Music_and_Sport_Singles_Shadowless_140.png'), (44, 97))],  # a small cup beside the bonsai
        'portrait': [(single(ART, 'Art_Singles_Shadowless_44.png'), (262, 24))],  # Qingdai's little portrait past the guitar
        'sunset': [(single(ART, 'Art_Singles_Shadowless_45.png'), (275, 24))],  # and her sunset beside it
        'star': [(drawn('star'), (164, 19))],  # fifty commissions: a gold star over the works shelf
        # Pieces that come from a kind of work (shared/growth.ts).
        'album': [(drawn('album'), (134, 84))],  # an open album on the big table
        'calendar': [(drawn('calendar'), (129, 19))],  # a calendar over the works shelf
        'books': [(drawn('books'), (12, 103))],  # a stack on top of the bookcase; the study has its own globe
        'letters': [(drawn('letters'), (146, 19))],  # a board of letters beside the calendar
        'ledger': [(drawn('ledger'), (155, 85))],  # a ledger on the big table
        'monitor': [(drawn('monitor'), (129, 133))],  # an old computer on the little table
        'briefcase': [(drawn('briefcase'), (3, 77))],  # a briefcase on the floor by the left wall, under the pot plant
        'readinglamp': [(drawn('readinglamp'), (125, 81))],  # a reading lamp at the left end of the big table, beside the album
        'postcards': [(drawn('postcards'), (2, 22))],  # postcards pinned on the wall left of the windows
        'toolbox': [(drawn('toolbox'), (36, 159))],  # a toolbox on the floor at the foot of the bookcase
        # A menu board on its stand against the left wall, under the briefcase (plan-1.6.md F1); the wall right of the gold
        # star has the clock, which the game draws over the room (tests/templates-registry.test.ts).
        'chalkboard': [(drawn('chalkboard'), (3, 89))],
        'cookbook': [(drawn('cookbook'), (65, 89))],  # a recipe book lying on the filing cabinet
        'cardline': [(drawn('cardline'), (199, 15))],  # greeting cards on a string across the top of the side window (F2)
        'newsletters': [(drawn('newsletters'), (62, 31))],  # newsletters on the second window's sill, for anyone to take
        # A stack of revision cards lying at the front of the bookcase top, in front of the books (plan-1.8.md H1). The
        # study's bookcase top is a little higher than the cafe's; both reach the stack's bottom row.
        'cardstack': [(drawn('cardstack'), (15, 112))],
        # Past fifty (road-to-1.1.md A9): hung on what wall there is left, on the counter, and in two corners nobody walks
        # through (tests/routes.test.ts). Each sits the same in the cafe and the study.
        'chime': [(drawn('chime'), (44, 17))],  # wind chimes between the two windows
        'aquarium': [(drawn('aquarium'), (4, 156))],  # sixty: a tank of goldfish in the corner below the bookcase
        'scroll': [(drawn('scroll'), (82, 16))],  # Laoshi's calligraphy between the window and the blackboard
        'teapot': [(drawn('teapot'), (227, 75))],  # a clay teapot on the counter, clear of the coffee machine
        'gramophone': [(drawn('gramophone'), (30, 50))],  # seventy-five: a gramophone against the wall under the first window
        'cushion': [(drawn('cushion'), (217, 99))],  # Chestnut's cushion, where the cat lies by the counter
        'hat': [(drawn('hat'), (305, 18))],  # a straw hat on a peg right of the front door
        'plaque': [(drawn('plaque'), (125, 1))],  # a hundred: a carved sign high on the back wall, red silk on its corners
    }

# Works-shelf icons, 8x8 each, in this order (shared/growth.ts WORK_ICONS):
# page (a framed picture), research (a blue book), edit (a letter), tidy (a wooden box), demo (a green ledger),
# letter (a sealed envelope), sheet (a ruled table), plan (a calendar page), album (an instant photo),
# resume (a sheet with a photo), notes (an open book with a bookmark), travel (a suitcase), tool (a wrench),
# document (a page with a dog-ear, a blue heading and lines of text), slides (a slide on a stand, a title and bars),
# menu (a card with a red band and prices, plan-1.6.md F1), recipe (a mixing bowl with a spoon in it),
# card (a cream card with a red heart, plan-1.6.md F2), newsletter (a sheet with a green masthead and lines of text),
# flashcards (a white card with a red line in front of a cream one, plan-1.8.md H1),
# ledgerbook (a pie chart in cream, red and green, plan-1.8.md H5), minigame (a blue gamepad, plan-1.8.md H2),
# comic (four panels, two by two, plan-1.8.md H3), picturebook (a closed book, a moon on its blue cover, plan-1.8.md H4),
# repair (a dark screen on a stand with a green prompt and cursor, plan-1.8.md H9),
# flowercard (a cream card with a red flower on a green stem, plan-2.0.md J4), booklist (a white list beside a blue book),
# bouquets (red, gold and pink heads in a cream wrap), decor (a room from above: tables, flowers, a door at the foot),
# bookclub (a speech bubble over three books), homelibrary (two shelves of coloured spines), all plan-2.0.md J14.
# The second year's eight (plan-2.1.md K5): minutes (a clipboard with ticks), quote (a sheet with a total in gold),
# infographic (a tall picture in blocks), quizgame (a question mark on blue), mealplan (a plate between fork and knife),
# invitation (an open envelope, a card coming out), planting (a sprout in a pot), timeline (a line with dots).
# Another eight (plan-2.1.md K40): speech (a microphone), form (boxes to tick), logo (a mark in a ring), labels (a jar with a label), phrases (two speech bubbles), plantcare (a leaf on a card), bookmarks (three strips).
# The third eight (plan-2.1.md K96): certificate (a sheet with a ribbon), wallpaper (a phone with hills), partyplan (a cake with a candle), notice (a sheet pinned up).
# The fourth eight (plan-2.1.md K174): howto (steps with numbers), timetable (a grid in colours), familytree (heads on a
# tree), costing (a cake and coins), moving (a box with tape), naturelog (a leaf on a page), interview
# (two people talking).
# The fifth eight (plan-2.1.md K242): yearbook (twelve little squares), programme (a folded sheet), colouring (a flower
# half coloured in), explainer (a knob on a curve), allergycard (a nut crossed out), messagebook (a heart on a book), glossary (letters down a page).
# The sixth eight (plan-2.1.md K266): essentials (a house with a cross), zine (a sheet in eight with its cut), dashboard (bars and a line), stocktake (jars on two shelves), replies (three letters), remembrance
# (one flower lying down), studyplan (days ticked off).
# The seventh eight (plan-2.1.md K373): errand (a paper with a stamp), pricelist (names and prices), floorplan (a room with a
# door), complaint (a letter with a mark), flowerplan (stems in a vase
# and a list), bedtime (a book under the moon). The clinic (docs/clinic.md): health (a sheet with a red cross).
ICONS = {
    'errand': ['kkkkkk..', 'kwwwwk..', 'kwuuwk..', 'kwwwwk..', 'kwuurrr.', 'kwwrrwrr', 'kkkrwwrr', '....rrr.'],
    'pricelist': ['kkkkkkkk', 'kwrrrrwk', 'kwwwwwwk', 'kuuwwwyk', 'kwwwwwwk', 'kuuuwwyk', 'kwwwwwwk', 'kkkkkkkk'],
    'floorplan': ['kkkkuukk', 'krrwwwwk', 'krrwwwwk', 'kwwwwyyk', 'kwwwwyyk', 'kwwwwwwk', 'kw..wwwk', 'kk..kkkk'],
    'complaint': ['kkkkkkk.', 'kwwwwwk.', 'kwuuwwk.', 'kwwwwrrr', 'kwuuwrrr', 'kwwwwwrw', 'kkkkkkwr', '......r.'],
    'flowerplan': ['.r..y...', 'rrryyy..', '.gg.g.kk', '..ggg.kw', '.uuuu.ku', '.uuuu.kw', '.uuuu.ku', '..uu..kk'],
    'health': ['.kkkkkk.', '.kwwwwk.', '.kwrrwk.', '.krrrrk.', '.kwrrwk.', '.kwwwwk.', '.kwllwk.', '.kkkkkk.'],
    # Copied into a book (docs/copied.md): a slip of paper over an open book.
    'copyin': ['..kkkk..', '..kwwk..', '..kllk..', 'kkkwwkkk', 'kwwkkwwk', 'kllwwllk', 'kwwwwwwk', 'kkkkkkkk'],
    'bedtime': ['....yy..', '...yy...', '...yy..y', '....yy..', 'kkkkkkkk', 'kwwkkwwk', 'kwwwwwwk', '.kkkkkk.'],
    'essentials': ['...kk...', '..krrk..', '.krrrrk.', 'krrrrrrk', 'kwwrrwwk', 'kwrrrrwk', 'kwwrrwwk', 'kkkkkkkk'],
    'zine': ['kkkkkkkk', 'kwkwkwkk', 'kwkwkwkk', 'kkrrrrkk', 'kwkwkukk', 'kwkwkukk', 'kwkwkukk', 'kkkkkkkk'],
    'dashboard': ['kkkkkkkk', 'kwwwwrrk', 'kwwwrwwk', 'kwrrwwuk', 'krwwuwuk', 'kwwuuwuk', 'kwuuuwuk', 'kkkkkkkk'],
    'stocktake': ['.rr.yy..', 'krrkyyk.', 'krrkyykk', 'nnnnnnnn', '.gg.ww..', 'kggkwwk.', 'kggkwwkk', 'nnnnnnnn'],
    'replies': ['kkkkkk..', 'kwwwwkk.', 'krwwrkwk', 'kwrrwkwk', 'kwwwwkrk', 'kkkkkkwk', '.kwwwwwk', '..kkkkkk'],
    'remembrance': ['........', '.ww.....', 'wwyw....', 'wyywg...', '.wwggg..', '....ggg.', '..g...gg', '.gg....g'],
    'studyplan': ['kkkkkkkk', 'kuuuuuuk', 'kwgwgwwk', 'kwwwwwwk', 'kwgwgwgk', 'kwwwwwwk', 'kwgwwwrk', 'kkkkkkkk'],
    'yearbook': ['kkkkkkkk', 'krrwuugk', 'krrwuugk', 'kwwwwwwk', 'kyywnnrk', 'kyywnnrk', 'kwwwwwwk', 'kkkkkkkk'],
    'programme': ['kkkk....', 'kwwwkkkk', 'kwrwkwwk', 'kwwwkllk', 'kwlwkwwk', 'kwlwkllk', 'kwwwkwwk', 'kkkkkkkk'],
    'colouring': ['..kk....', '.krrkk..', 'krrkwwk.', '.kkyykk.', 'kwwkkwwk', '.kkggkk.', '...gk...', '..ggkk..'],
    'explainer': ['k.......', 'k.....uu', 'k....u..', 'k...rr..', 'k...rr..', 'k.uu....', 'ku......', 'kkkkkkkk'],
    'allergycard': ['rrrrrrrr', 'rwwwwwrr', 'rwnnnrwr', 'rwnnrnwr', 'rwnrnnwr', 'rwrnnnwr', 'rrwwwwwr', 'rrrrrrrr'],
    'messagebook': ['kuuuuuuu', 'kurruurr', 'kurrrrrr', 'kuurrrru', 'kuuurruu', 'kuuuuuuu', 'kwwwwwww', '.kkkkkkk'],
    'glossary': ['kwwwwwww', 'krrwllll', 'kwwwwwww', 'kuuwllww', 'kwwwwwww', 'kggwllll', 'kwwwwwww', 'kkkkkkkk'],
    'howto': ['wwwwwwww', 'wrwlllww', 'wwwwwwww', 'wuwllllw', 'wwwwwwww', 'wgwlllww', 'wwwwwwww', 'dddddddd'],
    'timetable': ['kkkkkkkk', 'kwwwwwwk', 'krrwuuwk', 'kwwggwwk', 'kuuwrrwk', 'kwggwwwk', 'kwwwwuuk', 'kkkkkkkk'],
    'familytree': ['...rr...', '...rr...', '...nn...', '.nnnnnn.', '.n.nn.n.', 'uu.gg.yy', 'uu.gg.yy', '........'],
    'costing': ['..r.....', '.wwww...', 'wccccw..', 'nnnnnn.y', 'cccccc.y', 'nnnnnnyy', 'lllllyyy', '.....yyy'],
    'moving': ['........', 'nnnyynnn', 'ncccyccn', 'nccyyccn', 'nccyyccn', 'nccccccn', 'ncckkccn', 'nnnnnnnn'],
    'naturelog': ['kwwwwwww', 'kwwwwggw', 'kwwwgGgw', 'kwwgGggw', 'kwgGggww', 'kwwnwwww', 'kwnwlllw', 'kkkkkkkk'],
    'interview': ['www.....', 'wkw.....', 'www.uuuu', '.w..ukku', '....uuuu', '.rr...u.', 'rrrr..yy', 'rrrr.yyy'],
    'certificate': ['yyyyyyyy', 'ywwwwwwy', 'ywlllwwy', 'ywwwwwwy', 'ywllwrwy', 'ywwwrrry', 'yyyyyryy', '....r.r.'],
    'wallpaper': ['.kkkkkk.', '.kuuuyk.', '.kuuuuk.', '.kuuuuk.', '.kuguuk.', '.kgggGk.', '.kggGGk.', '.kkkkkk.'],
    'partyplan': ['...y....', '...r....', '..wrww..', '.wwwwww.', '.ccrccr.', '.nnnnnn.', '.cccccc.', 'llllllll'],
    'notice': ['...rr...', 'wwwrrwww', 'wwwwwwww', 'wddddddw', 'wwwwwwww', 'wllllllw', 'wllllwww', 'wwwwwwww'],
    'speech': ['...xx...', '..xllx..', '..xllx..', '..xllx..', '.x.xx.x.', '..xxxx..', '...xx...', '..xxxx..'],
    'form': ['.dddddd.', '.dgwlld.', '.dwwwwd.', '.dgwlld.', '.dwwwwd.', '.drwlld.', '.dwwwwd.', '.dddddd.'],
    'logo': ['..uuuu..', '.uwwwwu.', 'uwwffwwu', 'uwffffwu', 'uwwffwwu', 'uwwffwwu', '.uwwwwu.', '..uuuu..'],
    'labels': ['..kkkk..', '.cccccc.', '.cnnnnc.', '.cwwwwc.', '.cwllwc.', '.cwwwwc.', '.cnnnnc.', '.cccccc.'],
    'phrases': ['uuuuu...', 'uwwwu...', 'uuuuu...', '.u.ggggg', '...gwwwg', '...gwwwg', '...ggggg', '......g.'],
    'plantcare': ['wwwwwwww', 'wwwwggww', 'wwgggGgw', 'wggGgggw', 'wgGggggw', 'wwgggwww', 'wgwwwwww', 'wwwwwwww'],
    'bookmarks': ['rr.uu.gg', 'rw.uw.gw', 'rr.uu.gg', 'ry.uy.gy', 'rr.uu.gg', 'rr.uu.gg', 'rr.uu.gg', 'r..u..g.'],
    'minutes': ['..xxxx..', 'kkxGGxkk', 'kwwwwwwk', 'kgwllllk', 'kwwwwwwk', 'kgwllllk', 'kwwwwwwk', 'kkkkkkkk'],
    'quote': ['.dddddd.', '.dwwwwd.', '.dllwld.', '.dwwwwd.', '.dllwld.', '.dxxxxd.', '.dwwGGd.', '.dddddd.'],
    'infographic': ['.uuuuuu.', '.uwwwwu.', '.wwwwww.', '.wrrwlw.', '.wwwwww.', '.wlwggw.', '.wwwwww.', '.ffffff.'],
    'quizgame': ['uuuuuuuu', 'uuwwwuuu', 'uwuuuwuu', 'uuuuwuuu', 'uuuwuuuu', 'uuuuuuuu', 'uuuwuuuu', 'uuuuuuuu'],
    'mealplan': ['l.dddd.l', 'ldwwwwdl', 'ldwggwdl', '.dwrgwdl', 'ldwwwwdl', 'l.dddd.l', 'l......l', '........'],
    'invitation': ['..wwww..', '..wrrw..', 'p.wwww.p', 'ppwllwpp', 'pwppppwp', 'pwwppwwp', 'pwwwwwwp', 'pppppppp'],
    'planting': ['..g..g..', '.ggggg..', '..gg.gg.', '...gg...', '.kkkkkk.', '.oooooo.', '..oooo..', '..oooo..'],
    'timeline': ['...k....', '..rrr.ll', '...k....', '...k....', 'l.uuu...', '...k....', '..ggg.ll', '...k....'],
    'flowercard': ['yyyyyyyy', 'yyypyyyy', 'yyprpyyy', 'yyypgyyy', 'yyyggyyy', 'yyygyxxy', 'yyygyyyy', 'yyyyyyyy'],
    'booklist': ['wwwwwwww', 'wxxxxwuw', 'wwwwwwuw', 'wxxxwwuw', 'wwwwwwuw', 'wxxxxwww', 'wwwwwwww', 'wxxwwwww'],
    'bouquets': ['.rr..pp.', '.rrGGpp.', '..gGGg..', '...gg...', '..yggy..', '..yyyy..', '...yy...', '...yy...'],
    'decor': ['kkkkkkkk', 'kwwwwwwk', 'kwoowrwk', 'kwoowwwk', 'kwwwwwwk', 'kwrwoowk', 'kwwwoowk', 'kkk..kkk'],
    'bookclub': ['..wwwww.', '..wxwxw.', '..wwwww.', '...w....', 'mm.uu.gg', 'mm.uu.gg', 'mm.uu.gg', 'mm.uu.gg'],
    'homelibrary': ['kkkkkkkk', 'kmuGgrnk', 'kmuGgrnk', 'kkkkkkkk', 'kuogmrok', 'kuogmrok', 'kkkkkkkk', 'k......k'],
    'page': ['bbbbbbbb', 'byyyyyyb', 'byyssyyb', 'bygsssyb', 'bggggggb', 'bggggggb', 'bbbbbbbb', '........'],
    'research': ['.uuuuuu.', '.uwwwwuu', '.uuuuuuu', '.uyyyyuu', '.uuuuuuu', '.uuuuuuu', '.wwwwwwu', '.uuuuuu.'],
    'edit': ['........', 'ddddddd.', 'dwwwwwd.', 'ddwwwdd.', 'dwdrdwd.', 'dwwwwwd.', 'ddddddd.', '........'],
    'tidy': ['........', 'kkkkkkkk', 'koooooook'[:8], 'kkkkkkkk', 'kooookok', 'koooooook'[:8], 'kkkkkkkk', '........'],
    'demo': ['.gggggg.', '.gwwwwgg', '.gwllwgg', '.gwwwwgg', '.gwllwgg', '.gwwwwgg', '.gggggg.', '........'],
    'letter': ['........', 'pppppppp', 'ppwwwwpp', 'pwpwwpwp', 'pwwrrwwp', 'pwwrrwwp', 'pppppppp', '........'],
    'sheet': ['gggggggg', 'gwlwwlwg', 'llllllll', 'gwlwwlwg', 'llllllll', 'gwlwwlwg', 'gggggggg', '........'],
    'plan': ['.r.rr.r.', 'rrrrrrrr', 'rwwwwwwr', 'rwlwlwlr', 'rwwwwwwr', 'rwlwrwlr', 'rrrrrrrr', '........'],
    'album': ['.wwwwww.', '.wuuuyw.', '.wuuuuw.', '.wgguuw.', '.wggggw.', '.wwwwww.', '.wwwwww.', '........'],
    'resume': ['.dddddd.', '.dwwwwd.', '.duuwld.', '.duuwwd.', '.dwwwwd.', '.dlllld.', '.dwwwwd.', '.dddddd.'],
    'notes': ['........', 'uwwddwwu', 'ullddllu', 'uwwddwwu', 'ullddlru', 'uwwddwru', 'uuuuuuru', '......r.'],
    'travel': ['..kkkk..', '..k..k..', 'kkkkkkkk', 'kokookok', 'kokoskok', 'kokookok', 'kkkkkkkk', '.k....k.'],
    'menu': ['.wwwwww.', '.wrrrrw.', '.wwwwww.', '.wllwgw.', '.wwwwww.', '.wllwgw.', '.wwwwww.', '........'],
    'recipe': ['........', '....l...', '....l...', 'uuuuluuu', 'uwwwwwwu', '.uwwwwu.', '..uuuu..', '........'],
    'card': ['........', '.yyyyyy.', '.yryyry.', '.yrrrry.', '.yyrryy.', '.yyyyyy.', '.yyyyyy.', '........'],
    'newsletter': ['.dddddd.', '.dwwwwd.', '.dggggd.', '.dwwwwd.', '.dlwlld.', '.dwwwwd.', '.dlllwd.', '.dddddd.'],
    'flashcards': ['...ddddd', '...dyyyd', 'ddddddyd', 'dwwwwddd', 'drrrrd..', 'dwwwwd..', 'dllwwd..', 'dddddd..'],
    'ledgerbook': ['..dddd..', '.dyyrrd.', 'dyyyrrrd', 'dyyyrrrd', 'dyyyggdd', 'dyygggdd', '.dygggd.', '..dddd..'],
    'minigame': ['........', '........', '.uuuuuu.', 'uuxuuruu', 'uxxxurru', 'uuxuuuuu', '.uu..uu.', '........'],
    'comic': ['xxxxxxxx', 'xcwcxyyx', 'xcccxysx', 'xxxxxxxx', 'xpppxccx', 'xpwpxcsx', 'xpppxccx', 'xxxxxxxx'],
    'picturebook': ['.xxxxxxx', '.xrccGcx', '.xrcGGcx', '.xrccccx', '.xrggggx', '.xrwwwwx', '.xrwllwx', '.xxxxxxx'],
    'repair': ['xxxxxxxx', 'xvvvvvvx', 'xvgvvvvx', 'xvvgvvvx', 'xvgvlllx', 'xvvvvvvx', 'xxxxxxxx', '..xxxx..'],
    'tool': ['.....l.l', '.....lll', '....lll.', '...lll..', '..lll...', '.lll....', '.ll.....', '........'],
    'document': ['.ddddd..', '.dwwwdd.', '.duuuwwd', '.dwwwwwd', '.dllllwd', '.dwwwwwd', '.dlllwwd', '.ddddddd'],
    'slides': ['kkkkkkkk', '.wwwwww.', '.wffffw.', '.wwwwuw.', '.wgwuuw.', '.wwwwww.', '...kk...', '..k..k..'],
    'chart': ['k.......', 'k.....f.', 'k..a..f.', 'k..a..f.', 'kg.a..f.', 'kg.ag.f.', 'kg.ag.f.', 'kkkkkkkk'],
    'poster': ['...nn...', '.wwwwww.', '.waaaaw.', '.wassaw.', '.wggggw.', '.wwwwww.', '.wllllw.', '.wwwwww.'],
}
COLORS = {
    'b': (122, 82, 54, 255), 'y': (243, 226, 178, 255), 's': (226, 156, 84, 255), 'g': (104, 150, 96, 255),
    'u': (72, 104, 160, 255), 'w': (250, 246, 236, 255), 'd': (150, 130, 110, 255), 'r': (200, 72, 60, 255),
    'k': (120, 80, 48, 255), 'o': (176, 128, 80, 255), 'l': (150, 150, 150, 255), 'p': (214, 150, 150, 255),
    'x': (42, 34, 51, 255), 'G': (232, 184, 74, 255),
    'c': (196, 226, 236, 255), 'a': (112, 172, 204, 255), 'f': (236, 116, 44, 255), 'h': (168, 120, 48, 255),
    'm': (150, 70, 96, 255), 'n': (138, 44, 36, 255), 'v': (54, 66, 58, 255),
}
ORDER = ['page', 'research', 'edit', 'tidy', 'demo', 'letter', 'sheet', 'plan', 'album', 'resume', 'notes', 'travel', 'tool', 'document', 'slides', 'chart', 'poster', 'menu', 'recipe', 'card', 'newsletter', 'flashcards', 'ledgerbook', 'minigame', 'comic', 'picturebook', 'repair', 'flowercard', 'booklist', 'bouquets', 'decor', 'bookclub', 'homelibrary', 'minutes', 'quote', 'infographic', 'quizgame', 'mealplan', 'invitation', 'planting', 'timeline', 'speech', 'form', 'logo', 'labels', 'phrases', 'plantcare', 'bookmarks', 'certificate', 'wallpaper', 'partyplan', 'notice', 'howto', 'timetable', 'familytree', 'costing', 'moving', 'naturelog', 'interview', 'yearbook', 'programme', 'colouring', 'explainer', 'allergycard', 'messagebook', 'glossary', 'essentials', 'zine', 'dashboard', 'stocktake', 'replies', 'remembrance', 'studyplan', 'errand', 'pricelist', 'floorplan', 'complaint', 'flowerplan', 'bedtime', 'health', 'copyin']


# What the three shops along the street gather, each counting its own work (road-to-1.4.md D5). All drawn by hand, all
# on the walls, so nobody walks round them: the right wall past the window (three slots) and the corner left of the
# first window. The rooms share one skeleton (shops.py), so the slots are the same in each.
# Writes assets/sprites/grow-<shop>-<id>.png, in the repository since nothing in them comes from a pack:
#   print: grow-print-proof.png, grow-print-ivy.png, grow-print-typecase.png, grow-print-ribbon.png
#   studio: grow-studio-sketch.png, grow-studio-ivy.png, grow-studio-palette.png, grow-studio-gallery.png
#   workshop: grow-workshop-gear.png, grow-workshop-ivy.png, grow-workshop-clock.png, grow-workshop-blueprint.png
#   bakery (plan-1.6.md F1): grow-bakery-wheat.png, grow-bakery-ivy.png, grow-bakery-pin.png, grow-bakery-garland.png
#   post (plan-1.6.md F2): grow-post-stamp.png, grow-post-ivy.png, grow-post-horn.png, grow-post-map.png
#   flowershop (plan-2.0.md J4): grow-flowershop-seedtray.png, grow-flowershop-ivy.png, grow-flowershop-watercan.png,
#     grow-flowershop-basket.png
#   bookshop (plan-2.0.md J4): grow-bookshop-pricelist.png, grow-bookshop-ivy.png, grow-bookshop-bust.png,
#     grow-bookshop-ladder.png
# The bakery's two kinds of work bring pieces to the home shop too, among the overlays below: grow-chalkboard.png for a
# menu and grow-cookbook.png for a recipe; and the post office's (plan-1.6.md F2) grow-cardline.png for a greeting card
# and grow-newsletters.png for a newsletter. Revision cards (plan-1.8.md H1) bring grow-cardstack.png.
# A family ledger (plan-1.8.md H5) brings its piece into the print shop itself, where it was made, rather than home:
# grow-print-ledgerbook.png, an open account book on the counter (ROOM_WORK below; shared/towngrow.ts ROOM_WORK).
ROOM_DRAWN = {
    'ivy': ['....x....', '....x....', '..xxxxx..', '.xoooooox'[:9], '.xoooooox'[:9], '..xxxxx..', '.gg.g.gg.', 'g.g.g.g.g',
            '.g..g..g.', '.g.gg..g.', 'g...g.g..', '....g....', '...g.....'],
    'proof': ['xxxxxxxxxxxx', 'xkkkkkkkkkkx', 'xkwwwwwwwwkx', 'xkwxxxxxwwkx', 'xkwwwwwwwwkx', 'xkwxxxxxxwkx', 'xkwxxxxwwwkx',
              'xkwwwwwwwwkx', 'xkwxxxxxxwkx', 'xkwwwwwwrwkx', 'xkkkkkkkkkkx', 'xxxxxxxxxxxx'],
    'typecase': ['xxxxxxxxxxxxxx', 'xkkkkkkkkkkkkx', 'xkGkGkGkGkGkkx', 'xkkkkkkkkkkkkx', 'xkGkGkhkGkGkkx', 'xkkkkkkkkkkkkx',
                 'xkhkGkGkGkhkkx', 'xkkkkkkkkkkkkx', 'xkGkGkGkhkGkkx', 'xkkkkkkkkkkkkx', 'xxxxxxxxxxxxxx'],
    'ribbon': ['xxxxxxxxxxxx', 'xyyyyyyyyyyx', 'xyllllllllyx', 'xyyyyyyyyyyx', 'xyllllllyyyx', 'xyyyyyyyyyyx', 'xylllllyyyyx',
               'xyyyyyyyrryx', 'xyyyyyyrGGrx', 'xxxxxxxxrrxx', '........r.r.', '.......r...r'],
    'sketch': ['xxxxxxxxxxxx', 'xbbbbbbbbbbx', 'xbwwwwwwwwbx', 'xbwwwllwwwbx', 'xbwwlwwlwwbx', 'xbwwlwwlwwbx', 'xbwwwllwwwbx',
               'xbwwwlwwwwbx', 'xbwwllllwwbx', 'xbwwwwwwwwbx', 'xbbbbbbbbbbx', 'xxxxxxxxxxxx'],
    'palette': ['...xxxxxxx....', '.xxoooooooxx..', 'xooroooaoooox.', 'xoooooooooooox', 'xogoooofooxxx.', 'xoooooooox....',
                'xoouoooox.....', '.xooooooxx....', '..xxxxxxxx....'],
    'gallery': ['xxxxxx..xxxxxx', 'xbbbbx..xbbbbx', 'xbaagx..xbffbx', 'xbgggx..xbsfbx', 'xbbbbx..xbbbbx', 'xxxxxx..xxxxxx',
                '..............', '...xxxxxxxx...', '...xbbbbbbx...', '...xbuuuubx...', '...xbugGubx...', '...xbbbbbbx...',
                '...xxxxxxxx...'],
    'gear': ['xxxxxxxxxxxx', 'xkkkkkkkkkkx', 'xkuuuhhuuukx', 'xkuhhGGhhukx', 'xkuhGuuGhukx', 'xkhGuuuuGhkx', 'xkhGuuuuGhkx',
             'xkuhGuuGhukx', 'xkuhhGGhhukx', 'xkuuuhhuuukx', 'xkkkkkkkkkkx', 'xxxxxxxxxxxx'],
    'clock': ['...xxxxxx...', '..xkkkkkkx..', '.xkwwwwwwkx.', 'xkwwwxwwwwkx', 'xkwwwxwwwwkx', 'xkwwwxwwwwkx', 'xkwwwxxxwwkx',
              'xkwwwwwwwwkx', '.xkwwwwwwkx.', '..xkkkkkkx..', '...xxxxxx...', '.....GG.....', '.....GG.....'],
    # The bakery's: a sheaf of wheat tied with red, a rolling pin on its peg, a ribbon of little buns.
    'wheat': ['..G.G.G..', '.GhGhGhG.', '..GhGhG..', '.GhGhGhG.', '..GGGGG..', '...hGh...', '....h....', '...rrr...',
              '..r.h.r..', '....h....', '...h.h...', '..h...h..', '.h.....h.'],
    'pin': ['.......x........', '......x.x.......', '..xxxxxxxxxxxx..', 'xxooooooooooooxx', 'kkooooooooooookk',
            'xxooooooooooooxx', '..xxxxxxxxxxxx..'],
    'garland': ['rrrrrrrrrrrrrrrr', '.k...k....k...k.', 'kok.kok..kok.kok', 'kok.kok..kok.kok', '.k...k....k...k.'],
    # The post office's: the first stamp it sold, framed; a brass post horn on its cord; a map of the rounds, pins in it.
    'stamp': ['xxxxxxxxxxxx', 'xkkkkkkkkkkx', 'xkwwwwwwwwkx', 'xkwuuuuuuwkx', 'xkwuuGuuuwkx', 'xkwuggguuwkx', 'xkwgggggrwkx',
              'xkwwwwwwwwkx', 'xkwrrwwwwwkx', 'xkwwwwwwwwkx', 'xkkkkkkkkkkx', 'xxxxxxxxxxxx'],
    'horn': ['......x.x.......', '.....x...x......', '...hGGGGGGGh....', '..G.........G...', '..G..hGGh...GGGh',
             '..G.........GGGG', '...hGGGGGGGh..Gh'],
    'map': ['xxxxxxxxxxxxxx', 'xyyyyyyyyyyyyx', 'xyggyyyyuuyyyx', 'xygggylllluyyx', 'xyyggyyyyuuyyx', 'xyrlllllllyryx',
            'xyyyyylyyyyyyx', 'xyuuyylyyggyyx', 'xyuuyrlllgggyx', 'xyyyyyyyyyyyyx', 'xxxxxxxxxxxxxx'],
    'blueprint': ['..r........r..', 'xxxxxxxxxxxxxx', 'xuuuuuuuuuuuux', 'xuwwwwwuuwuuux', 'xuwuuuwuuwuuux', 'xuwuuuwwwwwuux',
                  'xuwwwwwuuuwuux', 'xuuuuwuuuuwuux', 'xuuuuwwwwwwuux', 'xuuuuuuuuuuuux', 'xxxxxxxxxxxxxx'],
}
# The flower shop's: a tray of seedlings on a little shelf, a watering can on its hook, a hanging basket of flowers.
# The bookshop's: the first price list in a frame, a little plaster bust on a bracket, the library ladder hung up.
ROOM_DRAWN['seedtray'] = ['.g...g...g..', 'ggg.ggg.ggg.', '.g...g...g..', 'xxxxxxxxxxxx', 'xbbbbbbbbbbx', 'xxxxxxxxxxxx', 'kkkkkkkkkkkk', '.k........k.']
ROOM_DRAWN['watercan'] = ['....xxxx......', '...x....x.....', '..xaaaaaax...x', '..xaccaaaxxxax', '..xaaaaaax....', '..xaaaaaax....', '..xxxxxxxx....']
ROOM_DRAWN['basket'] = ['......x.......', '.....x.x......', '....x...x.....', '...x.....x....', '..x.......x...', '..pgrgpgrgp...', '.gggggggggggg.', '.xkkkkkkkkkkx.', '..xkbkbkbkbx..', '...xkkkkkkx...', '....xxxxxx....', '.....g..g.....']
ROOM_DRAWN['pricelist'] = ['xxxxxxxxxxxx', 'xkkkkkkkkkkx', 'xkwwwwwwwwkx', 'xkwxxxwwrwkx', 'xkwwwwwwwwkx', 'xkwxxxxwrwkx', 'xkwwwwwwwwkx', 'xkwxxxwwrwkx', 'xkwwwwwwwwkx', 'xkwxxxxwrwkx', 'xkkkkkkkkkkx', 'xxxxxxxxxxxx']
ROOM_DRAWN['bust'] = ['...xxxx...', '..xwwwwx..', '..xwlwlx..', '..xwwwwx..', '...xwwx...', '..xwwwwx..', '.xwwwwwwx.', '.xwwwwwwx.', '.xxxxxxxx.', 'kkkkkkkkkk', '.k......k.', '..k....k..']
ROOM_DRAWN['ladder'] = ['.k........k.', '.kkkkkkkkkk.', '.k........k.', '.k........k.', '.kkkkkkkkkk.', '.k........k.', '.k........k.', '.kkkkkkkkkk.', '.k........k.', '.k........k.', '.kkkkkkkkkk.', '.k........k.']
ROOM_SLOTS = {'first': (234, 20), 'ivy': (7, 17), 'eighth': (252, 18), 'twentieth': (270, 18)}
# What a kind of work brings into the shop that does it (plan-1.8.md H5), by shop: (piece, where its top left goes).
# These lie on furniture, so each has a place of its own rather than a wall slot. The family ledger lies open on the
# right of the print shop's counter, over the galley (print.py, composing_frame at (216, 76)): ruled pages, a red
# margin line, the red cloth of its cover showing at the foot.
ROOM_DRAWN['ledgerbook'] = ['.xxxxxxxxxxxxx.', 'xwrwwwwxwrwwwwx', 'xwrlllwxwrlllwx', 'xwrwwwwxwrwwwwx', 'xwrllwwxwrllllx', 'xwwwwwwxwwwwwwx',
                            'xnnnnnnxnnnnnnx', '.xxxxxxxxxxxxx.']
# A small game (plan-1.8.md H2) puts a little game machine on the workshop's wall, on a shelf of its own between the
# tool board and the right-hand window: a blue cabinet with a yellow marquee, a lit screen, a stick and two red buttons.
# Written as grow-workshop-arcade.png.
ROOM_DRAWN['arcade'] = ['..xxxxxxxxx..', '.xuGGGGGGGux.', '.xuuuuuuuuux.', '.xuxxxxxxxux.', '.xuxaaaaaxux.', '.xuxacaaaxux.',
                        '.xuxaaaGaxux.', '.xuxaaaaaxux.', '.xuxxxxxxxux.', 'xuuuuuuuuuuux', 'xulllurruGuux', 'xuuuuuuuuuuux',
                        '.xuuuuuuuuux.', '.xuuuxGxuuux.', '.xuuuuuuuuux.', '.xxxxxxxxxxx.', 'kkkkkkkkkkkkk', 'xxxxxxxxxxxxx',
                        '.x.........x.', '..x.......x..']
# A comic (plan-1.8.md H3) pins a strip of four panels on the studio's wall, between the line of drawings and the
# right-hand window: sky, sand, pink and sky again, someone in each and a bubble. Written as grow-studio-strip.png.
ROOM_DRAWN['strip'] = ['.....r.....', 'xxxxxxxxxxx', 'xccccccGGcx', 'xcwwwcccccx', 'xccwcccsccx', 'xcccccxxxcx', 'xxxxxxxxxxx',
                       'xyyyyyyyyyx', 'xyyyywwwyyx', 'xysyyywyyyx', 'xxxxyyyyyyx', 'xxxxxxxxxxx', 'xpppppppppx', 'xpwwwpppspx',
                       'xppwppppxpx', 'xppppppxxxx', 'xxxxxxxxxxx', 'xcccccccccx', 'xcscwwwscx'[:10] + 'x', 'xcxxcwrwxcx',
                       'xcxxcccxxcx', 'xxxxxxxxxxx']
# A picture book (plan-1.8.md H4) is drawn in the studio but laid out in the print shop, so its piece stands there: a
# little book on the sill of the second window, a red spine, a moon over grass on its cover and a white title band.
# Written as grow-print-book.png.
ROOM_DRAWN['book'] = ['xxxxxxxxx', 'xrcccGccx', 'xrccGGccx', 'xrcccGccx', 'xrccccccx', 'xrggggggx', 'xrwwwwwwx', 'xrwllllwx',
                      'xrwwwwwwx', 'xxxxxxxxx']
# A flower card (plan-2.0.md J4) stands a little rack of cards between the second window and the blackboard of the
# flower shop; a book list pins a cork board of lists in the same place in the bookshop. Written as
# grow-flowershop-cardrack.png and grow-bookshop-listboard.png.
ROOM_DRAWN['cardrack'] = ['.xxxxx.', '.xwrwx.', '.xwwwx.', 'xxxxxxx', 'xwgwpwx', 'xwwwwwx', 'xxxxxxx', 'xwpwgwx', 'xwwwwwx', 'xxxxxxx', 'kkkkkkk', 'k.....k']
ROOM_DRAWN['listboard'] = ['xxxxxxx', 'xooooox', 'xwwoyyx', 'xwxoyxx', 'xwwoyyx', 'xwxoyxx', 'xwwoyyx', 'xooooox', 'xyyowwx', 'xyxowxx', 'xyyowwx', 'xooooox', 'xxxxxxx']
ROOM_WORK = {'print': [('ledgerbook', (245, 74)), ('book', (66, 26))], 'workshop': [('arcade', (182, 22))], 'studio': [('strip', (184, 17))],
             'flowershop': [('cardrack', (85, 24))], 'bookshop': [('listboard', (85, 24))]}
# Shop -> (piece, slot), in the order they come (shared/growth.ts ROOM_GROWTH).
ROOM_PIECES = {
    'print': [('proof', 'first'), ('ivy', 'ivy'), ('typecase', 'eighth'), ('ribbon', 'twentieth')],
    'studio': [('sketch', 'first'), ('ivy', 'ivy'), ('palette', 'eighth'), ('gallery', 'twentieth')],
    'workshop': [('gear', 'first'), ('ivy', 'ivy'), ('clock', 'eighth'), ('blueprint', 'twentieth')],
    'bakery': [('wheat', 'first'), ('ivy', 'ivy'), ('pin', 'eighth'), ('garland', 'twentieth')],
    'post': [('stamp', 'first'), ('ivy', 'ivy'), ('horn', 'eighth'), ('map', 'twentieth')],
    'flowershop': [('seedtray', 'first'), ('ivy', 'ivy'), ('watercan', 'eighth'), ('basket', 'twentieth')],
    'bookshop': [('pricelist', 'first'), ('ivy', 'ivy'), ('bust', 'eighth'), ('ladder', 'twentieth')],
}


def room_overlays():
    """Each street shop's pieces, one 320x180 overlay apiece, named grow-<shop>-<piece>.png."""
    for shop, pieces in ROOM_PIECES.items():
        for piece, slot in pieces:
            rows = ROOM_DRAWN[piece]
            img = Image.new('RGBA', (len(rows[0]), len(rows)), (0, 0, 0, 0))
            for y, row in enumerate(rows):
                assert len(row) == len(rows[0]), (piece, row)
                for x, c in enumerate(row):
                    if c != '.':
                        img.putpixel((x, y), COLORS[c])
            overlay([(img, ROOM_SLOTS[slot])]).save(OUT / f'grow-{shop}-{piece}.png', optimize=True)
    for shop, pieces in ROOM_WORK.items():
        for piece, at in pieces:
            overlay([(drawn_room(piece), at)]).save(OUT / f'grow-{shop}-{piece}.png', optimize=True)


def drawn_room(piece):
    """One of ROOM_DRAWN as a picture of its own size."""
    rows = ROOM_DRAWN[piece]
    img = Image.new('RGBA', (len(rows[0]), len(rows)), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        assert len(row) == len(rows[0]), (piece, row)
        for x, c in enumerate(row):
            if c != '.':
                img.putpixel((x, y), COLORS[c])
    return img


def overlay(pieces):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for piece, at in pieces:
        img.alpha_composite(piece, at)
    return img


def icons():
    img = Image.new('RGBA', (8 * len(ORDER), 8), (0, 0, 0, 0))
    for i, name in enumerate(ORDER):
        for y, row in enumerate(ICONS[name]):
            for x, c in enumerate(row):
                if c in COLORS:
                    img.putpixel((i * 8 + x, y), COLORS[c])
    return img


if __name__ == '__main__':
    import sys
    if '--icons' in sys.argv:  # only the works-shelf icons, which need no vendor art
        icons().save(OUT / 'works.png', optimize=True)
        sys.exit(print('wrote works.png'))
    if '--rooms' in sys.argv:  # only the street shops' pieces, which need no vendor art either
        room_overlays()
        sys.exit(print('wrote the street shops\' growth overlays'))
    room_overlays()
    PIECES = pieces_by_id()
    for gid, pieces in PIECES.items():
        overlay(pieces).save(OUT / f'grow-{gid}.png', optimize=True)
    icons().save(OUT / 'works.png', optimize=True)
    print('wrote', len(PIECES), 'growth overlays and works.png')
