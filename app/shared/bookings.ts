import { inDigits } from './datesin';
import { dateFormat, fill, locale, strings } from './i18n';
import { amountIn } from './recipes';
import { daysSaid, writtenDay } from './saiddays';
import { timeIn } from './when';

/** What someone has ordered and comes for on a day: who, what, how much of it is paid, and what is still owed. Under `desk.bookings`. Pure. */
export type Booking = {
  /** b<time> */ id: string; who: string; what: string; /** The day it is come for. */ day: string; at?: string;
  /** What it costs and what has been paid of it, in hundredths. */ sum?: number; paid?: number; /** A telephone number, or whatever else. */ note?: string;
  /** The day it was handed over. */ came?: string; /** The same every week (D32): once handed over, the next one stands there. */ weekly?: true;
};
export const [BOOKINGS_MOST, WHO_CHARS, WHAT_CHARS, BOOK_NOTE_CHARS] = [500, 30, 120, 80];
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const sumOk = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0 && (v as number) <= 1e9;

export function readBooking(v: unknown): Omit<Booking, 'id'> | null {
  const b = (v && typeof v === 'object' ? v : {}) as Partial<Booking>;
  const [who, what, note] = [words(b.who, WHO_CHARS), words(b.what, WHAT_CHARS), words(b.note, BOOK_NOTE_CHARS)];
  if (!who || !what || !dayOk(b.day)) return null;
  return {
    who, what, day: b.day, ...(typeof b.at === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(b.at) ? { at: b.at } : {}),
    ...(sumOk(b.sum) ? { sum: b.sum } : {}), ...(sumOk(b.paid) ? { paid: b.paid } : {}), ...(note ? { note } : {}), ...(dayOk(b.came) ? { came: b.came } : {}), ...(b.weekly === true ? { weekly: true as const } : {}),
  };
}
const byDay = (a: Booking, b: Booking) => a.day.localeCompare(b.day) || (a.at ?? '99').localeCompare(b.at ?? '99');
/** All that are still to come for, and as many of the ones handed over, the latest first, as there is room for. */
export function readBookings(v: unknown): Booking[] {
  const all = (Array.isArray(v) ? v : []).flatMap((x): Booking[] => { const b = readBooking(x); return b && /^b\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...b }] : []; });
  const open = all.filter((b) => !b.came).slice(0, BOOKINGS_MOST);
  const over = new Set(all.filter((b) => b.came).sort((a, b) => b.came!.localeCompare(a.came!)).slice(0, BOOKINGS_MOST - open.length).map((b) => b.id));
  return all.filter((b) => open.includes(b) || over.has(b.id));
}
/** The same day of a later week, today at the earliest. */
export function nextWeek(day: string, today: string): string {
  let next = day;
  do next = new Date(Date.parse(`${next}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10); while (next < today);
  return next;
}
/** "每周六", "Every Saturday". */
export const everyWeek = (day: string): string => fill(strings.ui.bookings.every, { day: dateFormat({ weekday: locale() === 'en' ? 'long' : 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`)) });
export const stillOpen = (all: readonly Booking[]): Booking[] => all.filter((b) => !b.came).sort(byDay);
/** Whether someone of this name has ordered before: how often, and the last of it. `but`: the one that is being changed. */
export function hadBefore(all: readonly Booking[], who: string, but?: string): { times: number; last: Booking } | null {
  const name = who.trim().toLowerCase();
  const theirs = all.filter((b) => name && b.id !== but && b.who.toLowerCase() === name).sort((a, b) => byDay(a, b) || a.id.localeCompare(b.id));
  return theirs.length ? { times: theirs.length, last: theirs.at(-1)! } : null;
}
/** Null for one without a price: nobody knows what is still to pay. */
export const owed = (b: Pick<Booking, 'sum' | 'paid'>): number | null => (b.sum ? Math.max(0, b.sum - (b.paid ?? 0)) : null);

const PARTS = /[、,，;；+\n]|\s+(?:and|&)\s+/i;
export type Item = { name: string; n: number; unit: string };
/** A year, a month or a day in a name says when, not how many: "2026年12月工时 2.5 小时", "2027年历 3 本". */
const SAYS_WHEN = /(?<![\d.])(?:20[23]\d(?![\d.])|\d{1,4}年|\d{1,2}(?:月(?!饼)|[日号]))/;
export const saysWhen = (s: string): boolean => SAYS_WHEN.test(s);
/** "生日蛋糕 1 个、曲奇两盒": each thing, how many, and in what. One without a number is one. */
export const itemsIn = (what: string): Item[] => inDigits(what).split(PARTS).map((s) => s.trim()).filter(Boolean).map((s) => {
  if (saysWhen(s)) {
    const last = /^(.*\S)\s+(\d+(?:\.\d+)?)\s*([^\d\s]{0,10})$/.exec(s);
    return last && !saysWhen(`${last[2]}${last[3]}`) ? { name: last[1], n: Number(last[2]), unit: last[3] } : { name: s, n: 1, unit: '' };
  }
  const { name, much } = amountIn(s);
  const m = /^(\d+(?:\.\d+)?)\s*(.*)$/.exec(much.trim());
  return m && name ? { name, n: Number(m[1]), unit: m[2].trim() } : { name: s, n: 1, unit: '' };
});
/** All that has to be ready for these, the same thing counted together. */
export function toMake(all: readonly Booking[]): Item[] {
  const by = new Map<string, Item>();
  for (const it of all.flatMap((b) => itemsIn(b.what))) {
    // "1 cake" and "2 cakes" are one thing.
    const key = `${it.name.toLowerCase().replace(/(?<=[a-z]{2}(?<!s))s$/, '')}|${it.unit.toLowerCase()}`;
    const had = by.get(key);
    by.set(key, had ? { ...had, name: it.n > had.n ? it.name : had.name, n: Math.round((had.n + it.n) * 100) / 100 } : it);
  }
  return [...by.values()];
}

const SUM = '(\\d+(?:\\.\\d{1,2})?)';
const PAID = new RegExp(`(?:定金|订金|押金|预付|先付|已付|付了|收了|deposit(?: of)?|paid)\\s*[¥￥$£€]?\\s*${SUM}\\s*(?:块钱?|元)?`, 'i');
const PAID_AFTER = new RegExp(`[¥￥$£€]?${SUM}\\s*(?:块钱?|元)?\\s*(?:定金|订金|deposit\\b)`, 'i');
const IN_FULL = /付清了?|付全款|全款|已付款|paid in full|all paid/i;
const PRICE = new RegExp(`(?:一共|总共|总价|价钱|共|total)?\\s*[¥￥$£€]\\s*${SUM}|(?:一共|总共|总价|价钱|共|total)\\s*${SUM}\\s*(?:块钱?|元)?|${SUM}\\s*(?:块钱?|元)`, 'i');
/** Only what is marked as one is the number of a country: "定金 100 138…" is money and then a telephone. */
const PHONE = /(?<!\d)(?:(?:\+\d{1,3}|00\d{1,3}|86)[ -]?)?(?:1[3-9]\d{9}|0\d{2,3}[ -]?\d{7,8}|\d{3,4}[ -]\d{3,4}[ -]\d{3,4})(?!\d)/;
/** The telephone number somebody left, ready to be dialled; null without one. */
export const phoneOf = (note = ''): string | null => PHONE.exec(note.normalize('NFKC'))?.[0].replace(/[^\d+]/g, '') ?? null;
const CLOCK = /(?:凌晨|早上|早晨|上午|中午|下午|傍晚|晚上|今晚)?\s*(?:\d{1,2}[:：]\d{2}(?:\s*[ap]m\b)?|(?:\d{1,2}|[一二两三四五六七八九十]{1,3})\s*点(?:半|一刻|三刻|钟|[一二三四五]?十[一二三四五六七八九]?分?|\d{1,2}分?)?|(?:at )?\d{1,2}\s*[ap]m\b)/i;
const MONTHS = '(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\\.?';
/** A day of the calendar written out; the days people only say are for daysSaid. */
const WRITTEN = new RegExp(`(?:\\d{4}\\s*[-/.年]\\s*)?\\d{1,2}\\s*(?:月|[-/])\\s*\\d{1,2}(?!\\d)\\s*[日号]?|(?<!\\d)\\d{1,2}\\s*号|\\b${MONTHS} \\d{1,2}(?:st|nd|rd|th)?\\b|\\b\\d{1,2}(?:st|nd|rd|th)? ${MONTHS}(?![a-z])`, 'i');
const hundredths = (s: string) => Math.round(Number(s) * 100);
/** One line as it is said over the counter: "王姐 周六下午3点 生日蛋糕 1 个 288 定金 100". What it does not say is left out. */
export function bookingIn(line: string, now: Date): Partial<Omit<Booking, 'id' | 'came'>> {
  let left = inDigits(line.normalize('NFKC')).replace(/\s+/g, ' ').trim();
  const take = (m: RegExpExecArray | null) => { if (m) left = `${left.slice(0, m.index)}\u0001${left.slice(m.index + m[0].length)}`; return m; };
  const out: Partial<Omit<Booking, 'id' | 'came'>> = {};
  const phone = take(PHONE.exec(left));
  if (phone) out.note = phone[0].trim();
  const paid = take(PAID.exec(left)) ?? take(PAID_AFTER.exec(left));
  if (paid) out.paid = hundredths(paid[1]);
  // "每周六", "every Saturday": the next one, and then again.
  const weekly = /每个?(?=(?:周|星期|礼拜)[一二三四五六日天1-7])|\b(?:every|each) (?=(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\b)/i;
  if (weekly.test(left)) { left = left.replace(weekly, ''); out.weekly = true; }
  const day = daysSaid(left, now)[0];
  if (day) { out.day = day.day; left = `${left.slice(0, day.end - day.said.length)}\u0001${left.slice(day.end)}`; }
  const written = day ? null : WRITTEN.exec(left);
  const on = written && writtenDay(written[0], now);
  if (on) { out.day = on; take(written); }
  const clock = take(CLOCK.exec(left));
  const at = clock && timeIn(clock[0]);
  if (at) out.at = at;
  const full = take(IN_FULL.exec(left));
  const price = take(PRICE.exec(left)) ?? take(/(?:^|(?<=[\s,，\u0001]))(\d{2,}(?:\.\d{1,2})?)(?=[\s,，\u0001]*$)/.exec(left));
  if (price) out.sum = hundredths(price[1] ?? price[2] ?? price[3]);
  if (full && out.sum) out.paid = out.sum;
  const rest = left.replace(/过?来[取拿]货?|(?:来|过来)?(?:取货?|拿)(?=[\s,，。\u0001]|$)|\b(?:to )?(?:pick(?:s|ing)? ?up|collects?)\b/gi, '\u0001').replace(/[\s,，。]*\u0001[\s,，。]*/g, '\u0001').replace(/^\u0001+|\u0001+$/g, '');
  const said = /^(.{1,14}?)\s*(?:订了?|想要|要了?|\bordered\b|\bwants?\b)\s*(\S.*)$/i.exec(rest) ?? /^([^\u0001,，]+?)\s*[\u0001,，]+\s*(.+)$/.exec(rest) ?? /^(\S+)\s+(.+)$/.exec(rest);
  const tidy = (s: string) => s.replace(/[\u0001,，]+/g, '、').replace(/^[、\s]+|[、\s]+$/g, '');
  if (said) { out.who = words(tidy(said[1]), WHO_CHARS); out.what = words(tidy(said[2]), WHAT_CHARS); } else if (rest) out.who = words(tidy(rest), WHO_CHARS);
  return out;
}
/** A month of what was picked up: how many bookings, the money of those with a price, and what there was most of. */
export function monthOf(all: readonly Booking[], month: string): { n: number; sum: number; most: Item[] } | null {
  const of = all.filter((b) => b.came?.startsWith(month));
  return of.length ? { n: of.length, sum: of.reduce((n, b) => n + (b.sum ?? 0), 0), most: toMake(of).sort((a, b) => b.n - a.n).slice(0, 3) } : null;
}
