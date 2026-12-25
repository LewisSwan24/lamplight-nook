/** Days by the lunar calendar (plan-2.1.md K382). Pure. */
export type LunarDay = { month: number; day: number; /** The second of two months with one number. */ leap: boolean };
const DAY_MS = 86_400_000;
/**
 * The lunar years from 1900 to 2049 (plan-2.1.md K468): the last digit is the month that comes twice, the three before it the months of 30 days,
 * the first whether the second of the two has 30. The computer's own calendar is a day out in some years: it puts the New Year of 2027 on
 * 7 February, and it is on the 6th.
 */
const YEARS = `
  04bd8 04ae0 0a570 054d5 0d260 0d950 16554 056a0 09ad0 055d2 04ae0 0a5b6 0a4d0 0d250 1d255 0b540 0d6a0 0ada2 095b0 14977
  04970 0a4b0 0b4b5 06a50 06d40 1ab54 02b60 09570 052f2 04970 06566 0d4a0 0ea50 16a95 05ad0 02b60 186e3 092e0 1c8d7 0c950
  0d4a0 1d8a6 0b550 056a0 1a5b4 025d0 092d0 0d2b2 0a950 0b557 06ca0 0b550 15355 04da0 0a5b0 14573 052b0 0a9a8 0e950 06aa0
  0aea6 0ab50 04b60 0aae4 0a570 05260 0f263 0d950 05b57 056a0 096d0 04dd5 04ad0 0a4d0 0d4d4 0d250 0d558 0b540 0b6a0 195a6
  095b0 049b0 0a974 0a4b0 0b27a 06a50 06d40 0af46 0ab60 09570 04af5 04970 064b0 074a3 0ea50 06b58 05ac0 0ab60 096d5 092e0
  0c960 0d954 0d4a0 0da50 07552 056a0 0abb7 025d0 092d0 0cab5 0a950 0b4a0 0baa4 0ad50 055d9 04ba0 0a5b0 15176 052b0 0a930
  07954 06aa0 0ad50 05b52 04b60 0a6e6 0a4e0 0d260 0ea65 0d530 05aa0 076a3 096d0 04afb 04ad0 0a4d0 1d0b6 0d250 0d520 0dd45
  0b5a0 056d0 055b2 049b0 0a577 0a4b0 0aa50 1b255 06d20 0ada0`.trim().split(/\s+/).map((h) => parseInt(h, 16));
let starts: { at: number; month: number; leap: boolean }[] | null = null;
let ends = 0;
function months() {
  if (starts) return starts;
  starts = [];
  let at = Date.UTC(1900, 0, 31) / DAY_MS;
  for (const y of YEARS) {
    for (let month = 1; month <= 12; month++) {
      starts.push({ at, month, leap: false });
      at += 29 + ((y >> (16 - month)) & 1);
      if (month !== (y & 15)) continue;
      starts.push({ at, month, leap: true });
      at += 29 + ((y >> 16) & 1);
    }
  }
  ends = at;
  return starts;
}
const by = new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
export function lunarOf(day: string): LunarDay {
  const n = Date.parse(`${day}T00:00:00Z`) / DAY_MS;
  const all = months();
  if (n >= all[0].at && n < ends) {
    let [low, high] = [0, all.length - 1];
    while (low < high) { const mid = (low + high + 1) >> 1; if (all[mid].at <= n) low = mid; else high = mid - 1; }
    return { month: all[low].month, day: n - all[low].at + 1, leap: all[low].leap };
  }
  // Outside those years the computer's own will do.
  const parts = by.formatToParts(new Date(n * DAY_MS));
  const month = parts.find((p) => p.type === 'month')!.value;
  return { month: parseInt(month, 10), day: Number(parts.find((p) => p.type === 'day')!.value), leap: /\D/.test(month) };
}
const after = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
/** The next day, today included, with this month and day; the 30th of a month that has only 29 is its last. */
export function nextLunar(of: LunarDay, today: string): string {
  for (let i = 0; i < 420; i++) {
    const day = after(today, i);
    const l = lunarOf(day);
    if (l.month !== of.month || l.leap) continue;
    if (l.day === of.day || (of.day === 30 && l.day === 29 && lunarOf(after(day, 1)).day === 1)) return day;
  }
  return today;
}
const TENS = ['\u521D', '\u5341', '\u5EFF', '\u4E09'];
const ONES = ['\u5341', '\u4E00', '\u4E8C', '\u4E09', '\u56DB', '\u4E94', '\u516D', '\u4E03', '\u516B', '\u4E5D'];
const MONTHS = ['\u6B63', '\u4E8C', '\u4E09', '\u56DB', '\u4E94', '\u516D', '\u4E03', '\u516B', '\u4E5D', '\u5341', '\u51AC', '\u814A'];
export const dayName = (d: number): string => (d === 10 ? '\u521D\u5341' : d === 20 ? '\u4E8C\u5341' : d === 30 ? '\u4E09\u5341' : TENS[Math.floor(d / 10)] + ONES[d % 10]);
export const monthName = (l: Pick<LunarDay, 'month' | 'leap'>): string => `${l.leap ? '\u95F0' : ''}${MONTHS[l.month - 1]}\u6708`;
const lunarNumber = (s: string): number => { if (/^\d+$/.test(s)) return Number(s); const [tens, ones] = [/^(?:\u5EFF|\u4E8C\u5341)/.test(s) ? 2 : /^\u4E09\u5341/.test(s) ? 3 : /^\u5341/.test(s) ? 1 : 0, ONES.indexOf(s.at(-1)!)]; return tens * 10 + (s === '\u521D\u5341' ? 10 : /\u5341$/.test(s) ? 0 : Math.max(0, ones)); };
const LUNAR_ONES = '[一二三四五六七八九]';
const LUNAR_DAYS = `(\\d{1,2}|初(?:${LUNAR_ONES}|十)|(?:二十|廿|十)${LUNAR_ONES}|二十|三十|十)\\s*[日号]?`;
const LUNAR_SAID = new RegExp(`(?:农历|阴历|旧历)的?\\s*闰?(\\d{1,2}|正|冬|腊|十[一二]?|${LUNAR_ONES})\\s*月\\s*${LUNAR_DAYS}`);
const LUNAR_MONTH = new RegExp(`(正|冬|腊)月\\s*${LUNAR_DAYS}`);
const LUNAR_DAY = new RegExp(`(?<![\\d年])(十[一二]?|${LUNAR_ONES})月(初(?:${LUNAR_ONES}|十)(?![个次天件条位点])|廿${LUNAR_ONES}?)`);
/** A day of the lunar calendar as it is written, "\u519C\u5386\u4E09\u6708\u521D\u516B", and how it stands in the words (plan-2.1.md K496). */
export function lunarIn(text: string): { month: number; day: number; said: string } | null {
  // "腊月二十三", "三月初三" and "八月廿一" are said of this calendar only, so they need no word for it (plan-2.1.md K534).
  const m = LUNAR_SAID.exec(text) ?? LUNAR_MONTH.exec(text) ?? LUNAR_DAY.exec(text) ?? /\blunar\s+(\d{1,2})[/.-](\d{1,2})(?!\d)/i.exec(text);
  if (!m) return null;
  const month = MONTHS.indexOf(m[1]) >= 0 ? MONTHS.indexOf(m[1]) + 1 : m[1] === '\u4E00' ? 1 : m[1] === '\u5341\u4E00' ? 11 : m[1] === '\u5341\u4E8C' ? 12 : Number(m[1]);
  const day = lunarNumber(m[2]);
  return month >= 1 && month <= 12 && day >= 1 && day <= 30 ? { month, day, said: m[0] } : null;
}
export const LUNAR_FEASTS = ['spring', 'lantern', 'dragonboat', 'qixi', 'midautumn', 'double9', 'laba', 'eve'] as const;
export type LunarFeast = (typeof LUNAR_FEASTS)[number];
const FEASTS: Record<string, LunarFeast> = { '1/1': 'spring', '1/15': 'lantern', '5/5': 'dragonboat', '7/7': 'qixi', '8/15': 'midautumn', '9/9': 'double9', '12/8': 'laba' };
export function feastOf(day: string): LunarFeast | null {
  const l = lunarOf(day);
  const next = l.month === 12 && l.day >= 29 ? lunarOf(after(day, 1)) : null;
  return next?.month === 1 ? 'eve' : l.leap ? null : FEASTS[`${l.month}/${l.day}`] ?? null;
}
