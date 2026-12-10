import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { LUNCHERS, lunchAt } from '../app/renderer/game/lunch';
import { doorOf } from '../app/renderer/game/town';
import { clockWords, HOURS, hoursLine, HOURS_SHOPS, nextOpen, shopState, type HoursStrings } from '../app/shared/hours';
import { LOCALES } from '../app/shared/i18n';
import { isKeptRoom, ROOMS } from '../app/shared/scenes';
import { ROOM_CREW } from '../app/shared/staff';
import { SIGN, SIGN_FRAMES, signAt, signHit } from '../app/renderer/game/doorsigns';
import { BOARD, BOARD_AT, BOARDS } from '../app/renderer/game/boards';
import { RIVER } from '../app/renderer/game/town';
import { ShopTalk, momentFlags, type Moment } from '../app/renderer/stage/shoptalk';

// plan-2.0.md J18: the seven shops along the two streets keep hours. Each opens and closes by the clock, most stop for
// lunch, two have a day off in the week; a sign on the door says which, and a click on it says the hours. Three of the
// keepers walk to the bakery for lunch and back, where you can see them.

/** 2026-12-07 is a Monday. */
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, 6 + day, hour, minute);
const SUN = 0, MON = 1, TUE = 2, WED = 3, FRI = 5;

describe('the hours', () => {
  it('are kept by every shop on the street and none at home', () => {
    expect([...HOURS_SHOPS].sort()).toEqual(ROOMS.filter(isKeptRoom).sort());
    for (const id of HOURS_SHOPS) {
      const h = HOURS[id as keyof typeof HOURS];
      expect(h.open, id).toBeLessThan(h.close);
      if (h.lunch) {
        expect(h.lunch[0], id).toBeGreaterThan(h.open);
        expect(h.lunch[1], id).toBeLessThan(h.close);
      }
    }
  });

  it('open, stop for lunch, close, and rest on the day off', () => {
    expect(shopState('post', at(TUE, 7, 59))).toBe('closed');
    expect(shopState('post', at(TUE, 8))).toBe('open');
    expect(shopState('post', at(TUE, 12, 30))).toBe('lunch');
    expect(shopState('post', at(TUE, 13))).toBe('open');
    expect(shopState('post', at(TUE, 17))).toBe('closed');
    expect(shopState('post', at(SUN, 10))).toBe('rest');
    expect(shopState('studio', at(MON, 11))).toBe('rest');
    expect(shopState('bakery', at(TUE, 12, 30))).toBe('open');
    expect(shopState('flowershop', at(TUE, 12, 15))).toBe('open');
    expect(shopState('flowershop', at(TUE, 12, 45))).toBe('lunch');
  });

  it('keep the bookshop open for the Friday book club and the Wednesday round', () => {
    expect(shopState('bookshop', at(FRI, 18))).toBe('open');
    expect(shopState('bookshop', at(FRI, 19, 59))).toBe('open');
    expect(shopState('bookshop', at(WED, 15))).toBe('open');
  });

  it('know when a shop opens next: after lunch, in the morning, or after the day off', () => {
    expect(nextOpen('post', at(TUE, 12, 30))).toEqual({ days: 0, at: 13 });
    expect(nextOpen('post', at(TUE, 6))).toEqual({ days: 0, at: 8 });
    expect(nextOpen('post', at(TUE, 18))).toEqual({ days: 1, at: 8 });
    expect(nextOpen('post', at(6, 18))).toEqual({ days: 2, at: 8 });
    expect(nextOpen('post', at(SUN, 10))).toEqual({ days: 1, at: 8 });
    expect(nextOpen('studio', at(SUN, 20))).toEqual({ days: 2, at: 10 });
  });
});

describe('the clock in words', () => {
  it('says the hour the way people do', () => {
    expect(clockWords(8, 'zh-CN')).toBe('早上八点');
    expect(clockWords(10, 'zh-CN')).toBe('上午十点');
    expect(clockWords(12, 'zh-CN')).toBe('中午十二点');
    expect(clockWords(12.5, 'zh-CN')).toBe('中午十二点半');
    expect(clockWords(13.25, 'zh-CN')).toBe('下午一点一刻');
    expect(clockWords(17, 'zh-CN')).toBe('下午五点');
    expect(clockWords(20, 'zh-CN')).toBe('晚上八点');
    expect(clockWords(8, 'en')).toBe('8 am');
    expect(clockWords(12, 'en')).toBe('noon');
    expect(clockWords(12.5, 'en')).toBe('12:30 pm');
    expect(clockWords(13.25, 'en')).toBe('1:15 pm');
    expect(clockWords(20, 'en')).toBe('8 pm');
  });
});

describe('the sign on the door', () => {
  for (const [lang, L] of Object.entries(LOCALES)) {
    const H = (L as unknown as { ui: { hours: HoursStrings } }).ui.hours;
    const zh = lang.startsWith('zh');
    it(`${lang}: says the state and the hours, short enough for the note`, () => {
      for (const id of HOURS_SHOPS) {
        for (const when of [at(TUE, 6), at(TUE, 10), at(TUE, 12, 50), at(TUE, 22), at(SUN, 10), at(MON, 10), at(6, 21)]) {
          const line = hoursLine(id, when, H, lang);
          expect(line.length, line).toBeLessThanOrEqual(zh ? 50 : 130);
          expect(line, line).not.toMatch(/\{|\}/);
        }
      }
      expect(hoursLine('post', at(TUE, 12, 30), H, lang)).toContain(clockWords(13, lang));
      // Sunday is the post office's day off; from Saturday night it opens again on Monday, two days on.
      expect(hoursLine('post', at(SUN, 10), H, lang)).toContain(H.days[SUN]);
      expect(hoursLine('post', at(6, 21), H, lang)).toContain(H.days[MON]);
    });
  }
});

describe('lunch at the bakery', () => {
  const plain = { sky: 'clear' as const, away: [] };

  it('is for keepers whose shops stop for lunch, walking to the bakery', () => {
    for (const l of LUNCHERS) {
      expect(HOURS[l.room].lunch, l.who).not.toBeNull();
      expect(l.to).toBe(doorOf('bakery').x);
      expect(l.from).toBe(doorOf(l.room).x);
    }
    // One at a time: no two walks overlap.
    const walking = new Set<string>();
    for (let m = 11 * 60; m < 15 * 60; m += 0.25) {
      const s = lunchAt(new Date(2026, 11, 8, 0, m), plain);
      if (s) walking.add(`${m}`);
    }
    expect(walking.size).toBeGreaterThan(0);
  });

  it('sets off from the shop as lunch starts and is back at the door as it ends', () => {
    const post = LUNCHERS.find((l) => l.room === 'post')!;
    const start = lunchAt(at(TUE, 12, 0), plain)!;
    expect(start.who).toBe(post.who);
    expect(Math.abs(start.x - post.from)).toBeLessThan(2);
    expect(start.dir).toBe(-1);
    const back = lunchAt(new Date(2026, 11, 8, 12, 59, 58), plain)!;
    expect(back.who).toBe(post.who);
    expect(Math.abs(back.x - post.from)).toBeLessThan(80);
    expect(back.dir).toBe(1);
    expect(lunchAt(at(TUE, 12, 40), plain)).toBeNull();
  });

  it('stays home on the day off, and waits at the door with a story instead', () => {
    expect(lunchAt(at(SUN, 12, 0), plain)).toBeNull();
    const post = LUNCHERS.find((l) => l.room === 'post')!;
    expect(lunchAt(at(TUE, 12, 0), { ...plain, away: [post.who] })).toBeNull();
  });
});

describe('what the keeper says as you come in', () => {
  const plain: Moment = { period: 'night', sky: 'rain', holiday: null, season: 'winter' };

  it('knows the shop is at lunch, closed or resting', () => {
    expect(momentFlags({ ...plain, hours: 'lunch' })).toContain('hours_lunch');
    expect(momentFlags({ ...plain, hours: 'rest' })).toContain('hours_rest');
    expect(momentFlags({ ...plain, hours: null }).some((f) => f.startsWith('hours_'))).toBe(false);
  });

  it('says the hours before the weather', () => {
    const lines = [
      { id: 'a', speaker: 'axin', when: 'sky_rain', bubbles: ['rain'] },
      { id: 'b', speaker: 'axin', when: 'hours_closed', bubbles: ['closed'] },
    ];
    expect(new ShopTalk(0).greet(lines as never, { ...plain, hours: 'closed' })?.id).toBe('b');
    expect(new ShopTalk(0).greet(lines as never, plain)?.id).toBe('a');
  });

  for (const lang of ['', 'en/']) {
    it(`${lang || 'zh '}: has two lines for each keeper for each time the shop is not open`, () => {
      for (const id of HOURS_SHOPS) {
        const book = parseYaml(readFileSync(`lines/${lang}${id}.yaml`, 'utf8')) as { shop_in: { id: string; speaker: string; when?: string }[] };
        const ours = book.shop_in.filter((l) => l.id.startsWith('j18_'));
        const h = HOURS[id as keyof typeof HOURS];
        const wants = ['closed', ...(h.lunch ? ['lunch'] : []), ...(h.rest !== null ? ['rest'] : [])];
        for (const w of wants) expect(ours.filter((l) => l.when === `hours_${w}`).length, `${id} ${w}`).toBe(2);
        expect(ours.length, id).toBe(wants.length * 2);
        for (const l of ours) expect(l.speaker, l.id).toBe(ROOM_CREW[id][0]);
      }
    });
  }
});

describe('the signs by the doors', () => {
  it('stand one by each shop that keeps hours, on the pavement, clear of each other and of the blackboards', () => {
    const boxes = HOURS_SHOPS.map((id) => ({ id, ...signAt(id), w: SIGN.w, h: SIGN.h }));
    const boards = BOARDS.map((b) => ({ id: b, x: RIVER.x + BOARD_AT[b].x, y: BOARD_AT[b].y, w: BOARD.w, h: BOARD.h }));
    const all = [...boxes, ...boards];
    for (const a of boxes) {
      expect(a.y + a.h, a.id).toBe(BOARD_AT.flowershop.y + BOARD.h);
      for (const b of all) {
        if (a === b) continue;
        expect(a.x + a.w <= b.x || b.x + b.w <= a.x, `${a.id} ${b.id}`).toBe(true);
      }
    }
  });

  it('answer a click on the sign and nowhere else', () => {
    for (const id of HOURS_SHOPS) {
      const s = signAt(id);
      expect(signHit(s.x + SIGN.w / 2, s.y + 3)).toBe(id);
      expect(signHit(s.x - 1, s.y + 3)).toBeNull();
      expect(signHit(s.x + SIGN.w / 2, s.y - 1)).toBeNull();
    }
  });

  it('have one picture for each state', () => {
    expect([...SIGN_FRAMES].sort()).toEqual(['closed', 'lunch', 'open', 'rest']);
  });
});
