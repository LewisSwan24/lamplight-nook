import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { inHand, MAP_COLS, MAP_PIECE, MAP_PIECES, MAP_ROWS, mapDone, mapMoment, piecesEarned, PIECE_ORDER, placePiece, readOldMap } from '../app/shared/oldmap';
import { LOCALES } from '../app/shared/i18n';
import { emptyTown, SHOP_STREET, TOWN_MOVE } from '../app/shared/town';
import { momentFlags } from '../app/renderer/stage/shoptalk';
import { parseLines } from '../app/renderer/translator/lines';

// plan-2.0.md J29: Uncle Page's old map of the town, in twelve pieces. One more turns up for each chapter of the year's
// story told and each book list made. Put together on the bookshop's reading table, it goes up on the wall, and the
// town map can show the town as it was when the clock still ran.

const DAY = '2027-06-02';

describe('the pieces', () => {
  it('is twelve pieces, four by three, each turning up in a fixed order that starts all over the map', () => {
    expect(MAP_PIECES).toBe(12);
    expect(MAP_COLS * MAP_ROWS).toBe(MAP_PIECES);
    expect([...PIECE_ORDER].sort((a, b) => a - b)).toEqual([...Array(MAP_PIECES).keys()]);
    const first = PIECE_ORDER.slice(0, 4);
    expect(new Set(first.map((p) => p % MAP_COLS)).size).toBe(4);
    expect(new Set(first.slice(0, 3).map((p) => Math.floor(p / MAP_COLS))).size).toBe(3);
  });

  it('one for each chapter told and each book list made, twelve at most', () => {
    expect(piecesEarned(0, 0)).toEqual([]);
    expect(piecesEarned(3, 2)).toEqual(PIECE_ORDER.slice(0, 5));
    expect(piecesEarned(12, 9)).toEqual([...PIECE_ORDER]);
  });

  it('keeps what is placed: each piece once, and the day the last went in', () => {
    let map = readOldMap(undefined);
    expect(map).toEqual({ placed: [] });
    const earned = piecesEarned(2, 1);
    expect(inHand(map, earned)).toEqual(earned);
    map = placePiece(map, earned[0], DAY)!;
    expect(map.placed).toEqual([earned[0]]);
    expect(inHand(map, earned)).toEqual(earned.slice(1));
    expect(placePiece(map, earned[0], DAY)).toBeNull();
    expect(placePiece(map, MAP_PIECES, DAY)).toBeNull();
    expect(placePiece(map, -1, DAY)).toBeNull();
    expect(mapDone(map)).toBe(false);
    for (const p of PIECE_ORDER) if (!map.placed.includes(p)) map = placePiece(map, p, DAY)!;
    expect(mapDone(map)).toBe(true);
    expect(map.done).toBe(DAY);
  });

  it('what Uncle Page has to say about it: nothing yet, a new piece to hand, half done, done', () => {
    expect(mapMoment({ placed: [] }, [])).toBeNull();
    expect(mapMoment({ placed: [] }, PIECE_ORDER.slice(0, 1))).toBe('new');
    expect(mapMoment({ placed: [PIECE_ORDER[0]] }, PIECE_ORDER.slice(0, 1))).toBe('part');
    expect(mapMoment({ placed: [...PIECE_ORDER], done: DAY }, [...PIECE_ORDER])).toBe('done');
  });

  it('a damaged map in the file keeps only the good pieces', () => {
    expect(readOldMap({ placed: [0, 0, 13, 'x', 2, 1.5], done: 7 })).toEqual({ placed: [0, 2] });
    expect(readOldMap({ placed: [...PIECE_ORDER], done: DAY })).toEqual({ placed: [...PIECE_ORDER], done: DAY });
    expect(readOldMap(null)).toEqual({ placed: [] });
  });
});

describe('the shop keeps it', () => {
  it('writes each placed piece down, once, and the day it was done', () => {
    const store = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-oldmap-')), 'memory.json'));
    (store as unknown as { data: { shop: unknown } }).data.shop = { done: 1, grown: [], told: [TOWN_MOVE], town: emptyTown() };
    const now = new Date(`${DAY}T10:00:00`);
    expect(store.placeMapPiece(PIECE_ORDER[0], now)).toBe(true);
    expect(store.placeMapPiece(PIECE_ORDER[0], now)).toBe(false);
    expect(store.shopState(now).town?.oldmap).toEqual({ placed: [PIECE_ORDER[0]] });
    for (const p of PIECE_ORDER.slice(1)) store.placeMapPiece(p, now);
    expect(store.shopState(now).town?.oldmap).toEqual({ placed: [...PIECE_ORDER], done: DAY });
  });
});

describe('the words and the picture', () => {
  it('has the card\'s words and what each shop was then, in both languages', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const O = (L.ui as Record<string, unknown>).oldmap as Record<string, unknown>;
      for (const k of ['title', 'intro', 'count', 'hand', 'empty', 'wrong', 'pickFirst', 'slot', 'piece', 'done', 'hung', 'wall', 'then', 'show', 'back']) expect(O?.[k], `${lang} oldmap.${k}`).toBeTruthy();
      expect(O.count).toContain('{placed}');
      expect(O.slot).toContain('{n}');
      expect(O.piece).toContain('{n}');
      // The clinic, the school and the counting house are new (docs/clinic.md): what stood there then is not written yet, and the map leaves it out.
      for (const shop of Object.keys(SHOP_STREET).filter((s) => s !== 'clinic' && s !== 'school' && s !== 'countinghouse')) expect((O.was as Record<string, string>)[shop], `${lang} was.${shop}`).toBeTruthy();
    }
  });

  it('Uncle Page talks about it as it goes', () => {
    for (const m of ['new', 'part', 'done'] as const) {
      expect(momentFlags({ period: 'day', sky: 'clear', holiday: null, season: 'summer', oldmap: m })).toContain(`oldmap_${m}`);
      for (const f of ['lines/bookshop.yaml', 'lines/en/bookshop.yaml']) {
        const lines = parseLines(readFileSync(f, 'utf8')).shop_idle.filter((l) => l.when === `oldmap_${m}`);
        expect(lines.length, `${f} ${m}`).toBeGreaterThanOrEqual(3);
        expect(lines.every((l) => l.speaker === 'jianbo')).toBe(true);
      }
    }
    expect(momentFlags({ period: 'day', sky: 'clear', holiday: null, season: 'summer' }).some((f) => f.startsWith('oldmap_'))).toBe(false);
  });

  it('draws the map in pieces of the right size, and its frame on the wall', () => {
    const { frames } = JSON.parse(readFileSync('assets/sprites/oldmap.json', 'utf8')) as { frames: Record<string, number[]> };
    expect(frames.map).toEqual([0, 0, MAP_COLS * MAP_PIECE, MAP_ROWS * MAP_PIECE]);
    expect(frames.wall).toHaveLength(4);
  });
});
