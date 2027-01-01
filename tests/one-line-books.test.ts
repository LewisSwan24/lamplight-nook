import { describe, expect, it } from 'vitest';
import { changeDesk, emptyDesk, type Desk, type DeskChange } from '../app/shared/desk';
import { meant } from '../app/shared/oneline';
import { forAfar } from '../app/shared/onday';

const D = '2026-12-29';
const at = (h: number, m = 0) => new Date(2026, 11, 29, h, m);
const build = (...cs: DeskChange[]): Desk => cs.reduce((d, c, i) => changeDesk(d, c, D, 100 + i) ?? (() => { throw new Error(JSON.stringify(c)); })(), emptyDesk());
const pill = (name: string, hours: string[], who?: string): DeskChange => ({ do: 'keepPill', pill: { name, ...(who ? { who } : {}), at: hours, each: 1, taken: [] } });
const first = (line: string, desk: Desk, now = at(20, 5)) => meant(line, desk, D, now)[0];
const after = (line: string, desk: Desk, now = at(20, 5)) => { const m = first(line, desk, now); return m && changeDesk(desk, m.change, D, 900); };

describe('a line for the new books', () => {
  const two = build(pill('降压药', ['08:00', '20:00'], '妈妈'), pill('维生素', ['08:00']));
  it('ticks the medicine that is meant, at the hour it is nearest to', () => {
    expect(first('妈妈吃了降压药', two)).toMatchObject({ to: 'pill', change: { do: 'takePill', at: '20:00', when: '20:05' } });
    expect(first('吃了降压药', two, at(8, 30))).toMatchObject({ change: { at: '08:00' } });
    expect(after('吃过维生素了', two)!.pills[1].taken).toHaveLength(1);
    // Two are open at eight and nobody said which: it is asked.
    expect(first('吃药了', two, at(8, 10))).toMatchObject({ to: 'pill', ask: true });
    expect(first('吃过药了', build(pill('维生素', ['08:00'])), at(8, 10))?.to).toBe('pill');
    expect(first('took vitamin D', build(pill('Vitamin D', ['08:00'])))?.to).toBe('pill');
    expect(first('吃了面条', two)?.to).not.toBe('pill');
    // What a phone may not see, it cannot write to either.
    expect(first('吃了降压药', forAfar(two))?.to).not.toBe('pill');
  });
  it('counts what was used, sold or came in, and leaves money to the accounts', () => {
    const desk = build({ do: 'keepStock', stock: { name: '曲奇', n: 10, unit: '盒', moves: [] } });
    for (const [line, n] of [['曲奇卖了 2 盒', 8], ['用了 3 盒曲奇', 7], ['进货 曲奇 24 盒', 34]] as const) expect(after(line, desk)!.stock[0].n, line).toBe(n);
    expect(first('卖了曲奇 96元', desk)?.to).toBe('purse');
    expect(first('曲奇卖了 20 盒', desk)?.to).not.toBe('stock');
    expect(first('used 3 boxes', desk)?.to).not.toBe('stock');
  });
  it('writes a booking down, and who came for it or has paid', () => {
    const m = first('王姐 周六下午3点 蛋糕 1 个 288 定金 100', emptyDesk())!;
    expect(m).toMatchObject({ to: 'booking', change: { do: 'keepBooking', booking: { who: '王姐', sum: 28800, paid: 10000, day: '2027-01-02', at: '15:00' } } });
    const desk = changeDesk(emptyDesk(), m.change, D, 5)!;
    expect(after('王姐取走了', desk)!.bookings[0].came).toBe(D);
    expect(first('小李取走了', desk)?.to).not.toBe('came');
    const owes = build({ do: 'keepReceipt', receipt: { no: '1', day: D, to: '陈老师', lines: [{ what: 'x', n: 1, each: 9600 }], paid: 0 } });
    expect(first('陈老师付清了', owes)).toMatchObject({ to: 'settled', what: '陈老师 96.00' });
  });
  it('homework, the bag and the clock', () => {
    expect(after('语文作业 背诵第3课', emptyDesk())!.homework[0]).toMatchObject({ subject: '语文', text: '背诵第3课' });
    expect(first('明天带跳绳', emptyDesk())?.to).not.toBe('bag');
    for (const q of ['明天要带什么', '语文作业是什么', 'what to bring tomorrow', '王姐取走了吗']) expect(first(q, build({ do: 'keepBag', text: '水杯', days: [1] }, { do: 'keepBooking', booking: { who: '王姐', what: 'x', day: D } }))?.to ?? '', q).not.toMatch(/bag|homework|came/);
    expect(first('明天带跳绳', build({ do: 'keepBag', text: '水杯', days: [1] }))).toMatchObject({ to: 'bag', what: '跳绳' });
    const on = after('开工 张总 海报', build({ do: 'addWork', work: { who: '张总', day: D, minutes: 30 } }))!;
    expect(on.worktime.going).toMatchObject({ who: '张总', what: '海报' });
    expect(first('收工', on)?.to).toBe('workEnd');
    expect(first('收工', emptyDesk())?.to).not.toBe('workEnd');
  });
});
