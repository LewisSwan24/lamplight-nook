import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { changeDesk, emptyDesk, type Desk, type DeskChange } from '../app/shared/desk';
import { eachLine, type ListedIn } from '../app/shared/eachline';
import { meant } from '../app/shared/oneline';
import { kindOf, leftOf, purseMonth, tightest } from '../app/shared/purse';

/** What is written on the desk (plan-2.1.md): one line that finds its place, a list pasted in, steps taken back, and the accounts. A Friday. */
const TODAY = '2026-12-25';
const NOW = new Date('2026-12-25T10:00:00');
const put = (desk: Desk, ...changes: DeskChange[]) => changes.reduce((d, c, i) => {
  const next = changeDesk(d, c, TODAY, NOW.getTime() + i * 1000);
  if (!next) throw new Error(`refused: ${JSON.stringify(c)}`);
  return next;
}, desk);
const say = (desk: Desk, line: string) => meant(line, desk, TODAY);

describe('one line finds its place (K406)', () => {
  const lines: [string, string, (d: Desk) => unknown, unknown][] = [
    ['午饭 35 块', 'purse', (d) => d.purse.map((l) => [l.day, l.sum, l.kind, l.note]), [[TODAY, 3500, 'eatout', '午饭']]],
    ['昨天打车 23.5', 'purse', (d) => d.purse.map((l) => [l.day, l.sum, l.kind]), [['2026-12-24', 2350, 'travel']]],
    ['spent $12 on lunch', 'purse', (d) => d.purse.map((l) => [l.sum, l.kind, l.note]), [[1200, 'eatout', 'lunch']]],
    ['收到工资 8000', 'purse', (d) => d.purse.map((l) => [l.sum, l.kind]), [[800000, 'pay']]],
    ['午饭 35 晚饭 60 打车 20', 'purse', (d) => d.purse.map((l) => l.sum), [3500, 6000, 2000]],
    ['体重 60.5', 'gauge', (d) => d.gauges.map((g) => [g.name, g.list.map((m) => [m.day, m.v])]), [['体重', [[TODAY, 60.5]]]]],
    ['买鸡蛋和牛奶', 'buying', (d) => d.buying.list.map((b) => b.text), ['鸡蛋', '牛奶']],
    ['护照放在书柜第二格', 'things', (d) => d.things.map((t) => [t.name, t.place]), [['护照', '书柜第二格']]],
    ['喝了一杯水', 'water', (d) => d.water.days, { [TODAY]: 1 }],
    ['交电费 120 28号', 'billOnce', (d) => d.bills.map((b) => [b.text, b.day, b.sum]), [['电费', '2026-12-28', 12000]]],
  ];
  for (const [line, to, look, want] of lines) {
    it(`${line} -> ${to}`, () => {
      const m = say(emptyDesk(), line).find((x) => x.to === to);
      expect(m, JSON.stringify(say(emptyDesk(), line))).toBeTruthy();
      expect(look(put(emptyDesk(), m!.change))).toEqual(want);
    });
  }

  it('a plain note stays a note', () => {
    for (const line of ['小王喜欢第二个方案', '周五九点交', '坐 35 路', 'get some sleep', 'put the meeting on the calendar', '第 12 页有错', '房间 1203']) expect(say(emptyDesk(), line).map((m) => m.to), line).toEqual([]);
  });

  it('a weight goes into its page in the unit the page is kept in, whatever it was said in (K514)', () => {
    const kept = (unit: string) => put(emptyDesk(), { do: 'addGauge', name: '体重', unit, mark: { day: '2026-12-20', v: 60 } });
    const now = (unit: string, line: string) => put(kept(unit), say(kept(unit), line).find((m) => m.to === 'gauge')!.change).gauges[0].list.at(-1)!.v;
    expect([now('kg', '体重 130 斤'), now('斤', '体重 65 公斤'), now('斤', '体重 131'), now('kg', '体重 65.2')]).toEqual([65, 130, 131, 65.2]);
  });

  it('what is asked is not written down (K498)', () => {
    let d = emptyDesk();
    d = changeDesk(d, { do: 'addHabit', name: '读书', on: [0, 1, 2, 3, 4, 5, 6] }, '2026-12-25', 1) ?? d;
    for (const line of ['要买什么', '还要买啥', '买点什么好', '需要买什么吗', '雨伞借给谁了', '护照放在哪', '护照放在哪里了', '今天读书了吗', '每周几游泳', 'buy what', 'lent who the drill']) expect(say(d, line), line).toEqual([]);
    for (const [line, to] of [['买几个苹果', 'buying'], ['雨伞借给小王了', 'lent'], ['护照放在抽屉里', 'things'], ['今天读书了', 'habit']] as const) expect(say(d, line).map((m) => m.to), line).toContain(to);
  });
  it('"every" before the day is no part of the name (K495)', () => {
    const m = say(emptyDesk(), 'swimming every Tuesday 7pm to 8pm').find((x) => x.to === 'weekly')!;
    expect(put(emptyDesk(), m.change).weekly.list.map((x) => x.text)).toEqual(['swimming']);
  });

  it('a bill paid goes into the accounts once', () => {
    const due = put(emptyDesk(), say(emptyDesk(), '交电费 120 28号')[0].change);
    const paid = say(due, '交了电费').find((m) => m.to === 'paid');
    expect(paid).toBeTruthy();
    expect(put(due, paid!.change).purse.map((l) => l.sum)).toEqual([12000]);
  });
});

describe('a list pasted in, line by line (K525 to K527)', () => {
  const paste = (to: ListedIn, text: string, desk = emptyDesk(), id?: string) => text.split('\n').reduce((d, line) => {
    const one = eachLine(to, line, d, TODAY, id);
    return one ? put(d, one.change) : d;
  }, desk);

  it('accounts of the last days, each on its day', () => {
    expect(paste('purse', '12-20 午饭 35\n20号 超市 120\n2026-10-03 打车 41.5').purse.map((l) => [l.day, l.sum])).toEqual([['2026-12-20', 3500], ['2026-12-20', 12000], ['2026-10-03', 4150]]);
  });

  it('books, with the line of names above them left out and none twice', () => {
    expect(paste('reading', '书名\t作者\n《活着》余华\nEmma by Jane Austen\n《活着》余华').reading.map((b) => [b.title, b.by])).toEqual([['活着', '余华'], ['Emma', 'Jane Austen']]);
  });

  it('chores, by how often', () => {
    expect(paste('chores', '洗窗帘 90\n换滤芯，每半年\n浇花 每3天').chores.map((c) => [c.name, c.every])).toEqual([['洗窗帘', 90], ['换滤芯', 182], ['浇花', 3]]);
  });

  it('where things are, and one that moved stands once', () => {
    expect(paste('things', '护照\t书柜第二格\n备用钥匙，鞋柜\n护照\t抽屉').things.map((t) => [t.name, t.place])).toEqual([['护照', '抽屉'], ['备用钥匙', '鞋柜']]);
  });

  it('a whole day: an hour each, or until the next begins', () => {
    const plan = paste('plan', '7:00 起床\n7:30 早饭\n9:00-11:30 写稿\n下午2点到4点 开会').plan[TODAY];
    expect(plan.map((b) => [b.at, b.to, b.text])).toEqual([['07:00', '07:30', '起床'], ['07:30', '08:30', '早饭'], ['09:00', '11:30', '写稿'], ['14:00', '16:00', '开会']]);
  });

  it('numbers under their days', () => {
    const weight = say(emptyDesk(), '体重 60.5')[0].change;
    const desk = put(emptyDesk(), weight);
    expect(paste('gauge', '12-20 61.2\n12-22 60.9', desk, desk.gauges[0].id).gauges[0].list.map((m) => [m.day, m.v])).toEqual([['2026-12-20', 61.2], ['2026-12-22', 60.9], [TODAY, 60.5]]);
  });
});

describe('taking a change back (K77, K407)', () => {
  const store = () => new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-desk-')), 'memory.json'));
  const at = (s: number) => new Date(NOW.getTime() + s * 1000);

  it('the last one first, and all of them one by one', () => {
    const m = store();
    m.changeDesk({ do: 'addNote', text: 'one' }, at(0));
    m.changeDesk({ do: 'addNote', text: 'two' }, at(2));
    m.changeDesk({ do: 'keepLine', line: { day: TODAY, sum: 3500, kind: 'eatout', note: '午饭' } }, at(4));
    expect(m.steps().map((s) => s.tool)).toEqual(['purse', 'notes', 'notes']);
    m.takeBack();
    expect(m.desk().purse).toEqual([]);
    expect(m.desk().notes.map((n) => n.text).sort()).toEqual(['one', 'two']);
    m.takeBack();
    m.takeBack();
    expect(m.desk().notes).toEqual([]);
    expect(m.takeBack()).toBe(null);
  });

  it('something taken off a list comes back even when the list has changed since, and what was added stays', () => {
    const m = store();
    m.changeDesk({ do: 'addNote', text: 'one' }, at(0));
    m.changeDesk({ do: 'addNote', text: 'two' }, at(2));
    const one = m.desk().notes.find((n) => n.text === 'one')!;
    m.changeDesk({ do: 'dropNote', id: one.id }, at(4));
    const drop = m.steps()[0];
    expect(drop).toMatchObject({ how: 'gone', text: 'one', can: true });
    m.changeDesk({ do: 'addNote', text: 'three' }, at(6));
    m.takeBack(drop.id);
    expect(m.desk().notes.map((n) => n.text).sort()).toEqual(['one', 'three', 'two']);
  });

  it('is in the file as well, and the steps end with the app', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'lamplight-desk-')), 'memory.json');
    const m = new MemoryStore(file);
    m.changeDesk({ do: 'addNote', text: 'one' }, at(0));
    m.changeDesk({ do: 'addNote', text: 'two' }, at(2));
    m.takeBack();
    const again = new MemoryStore(file);
    expect(again.desk().notes.map((n) => n.text)).toEqual(['one']);
    expect(again.steps()).toEqual([]);
  });
});

describe('the accounts (K116, K424)', () => {
  const desk = put(emptyDesk(),
    { do: 'keepLine', line: { day: '2026-12-01', sum: 300000, kind: 'home', note: '房租' } },
    { do: 'keepLine', line: { day: '2026-12-20', sum: 1010, kind: 'eatout', note: '早饭' } },
    { do: 'keepLine', line: { day: '2026-12-20', sum: 2020, kind: 'eatout', note: '午饭' } },
    { do: 'keepLine', line: { day: '2026-12-21', sum: 800000, kind: 'pay', note: '工资' } },
    { do: 'keepLine', line: { day: '2026-11-30', sum: 9900, kind: 'fun', note: '电影' } });

  it('adds up a month and nothing of another', () => {
    const m = purseMonth(desk.purse, '2026-12');
    expect([m.out, m.in]).toEqual([303030, 800000]);
    expect(m.kinds).toEqual([{ kind: 'home', sum: 300000 }, { kind: 'eatout', sum: 3030 }]);
    expect(m.lines.map((l) => l.note)).toEqual(['工资', '午饭', '早饭', '房租']);
  });

  it('says what is left of a limit, less than nothing when it is over, and names the tightest', () => {
    const most = { all: 400000, eatout: 3000 };
    expect(leftOf(desk.purse, most, '2026-12')).toEqual([{ key: 'all', most: 400000, left: 96970 }, { key: 'eatout', most: 3000, left: -30 }]);
    expect(tightest(desk.purse, most, { day: '2026-12-25', kind: 'eatout' })?.key).toBe('eatout');
    expect(tightest(desk.purse, most, { day: '2026-12-25', kind: 'pay' })).toBe(null);
  });

  it('knows a kind by the words, not by a word inside another', () => {
    const kinds = { 车厘子: 'food', 衣柜: 'home', 咖啡: 'eatout', 感冒药: 'health', 高铁票: 'travel', 'business lunch': 'eatout', 'bus fare': 'travel', 'phone bill': 'home' };
    expect(Object.fromEntries(Object.keys(kinds).map((k) => [k, kindOf(k)]))).toEqual(kinds);
  });

  it('refuses a line with no sum or a sum below nothing', () => {
    for (const sum of [0, -5, 1.5]) expect(changeDesk(desk, { do: 'keepLine', line: { day: TODAY, sum, kind: 'food' } }, TODAY, NOW.getTime())).toBe(null);
  });
});
