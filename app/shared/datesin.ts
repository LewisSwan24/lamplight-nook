/**
 * The days and the things to do written in a work (plan-2.1.md K240), found by reading its lines, so that they can be pinned up as
 * notes. Works only from what is written plainly: no guesses about "next Friday". Pure.
 */
import { timeIn as timeSaid } from './when';

export type DateIn = { text: string; due?: string; at?: string };
export const DATES_MOST = 40;
const TEXT_MOST = 120;
/** A day without a year that has gone by more than this many days ago is next year's. */
const LAST_YEAR_AFTER = 180;
const DAY = 86_400_000;

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const NAME = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const WHOLE = /(\d{4})\s*(?:年|[-/.])\s*(\d{1,2})\s*(?:月|[-/.])\s*(\d{1,2})(?!\d)\s*[日号]?/;
const SHORT = /(?<!\d)(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/;
const MONTH_FIRST = new RegExp(`\\b${NAME}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!:\\d)(?:,?\\s+(\\d{4}))?`, 'i');
const DAY_FIRST = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${NAME}\\b\\.?(?:,?\\s+(\\d{4}))?`, 'i');
const BOX = /^\s*(?:[-*•]\s*)?(?:\[\s?\]|[☐□])\s*(.+)$/;

const two = (n: number) => String(n).padStart(2, '0');
function dayOf(y: number | undefined, m: number, d: number, today: string, over: number): string | null {
  const real = (year: number) => { const t = new Date(Date.UTC(year, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${year}-${two(m)}-${two(d)}` : null; };
  if (y) return real(y);
  const year = Number(today.slice(0, 4));
  const this_ = real(year);
  return this_ && (Date.parse(today) - Date.parse(this_)) / DAY > over ? real(year + 1) : this_;
}
const TENS = /^(?:([二三])?十)?([一二三四五六七八九])?$/;
const hanNumber = (s: string) => { const m = TENS.exec(s.replace('廿', '二十').replace('初', '')); return m ? (s.replace('廿', '二十').includes('十') ? (m[1] ? '一二三'.indexOf(m[1]) + 1 : 1) * 10 : 0) + (m[2] ? '一二三四五六七八九'.indexOf(m[2]) + 1 : 0) : 0; };
/** "一月二十日" and, at the head of a line, "1/15" with something after it, as the days they are (plan-2.1.md K475). */
export const inDigits = (line: string): string => line.replace(/([一二三四五六七八九十]{1,2})月([一二三四五六七八九十廿]{1,3})([日号])/g, (all, m: string, d: string, end: string) => (hanNumber(m) && hanNumber(d) ? `${hanNumber(m)}月${hanNumber(d)}${end}` : all))
  .replace(/^(\s*(?:[-*•]\s*)?)(\d{1,2})\/(\d{1,2})(?!\s*(?:[杯勺茶汤匙寸英页小块片只斤个磅]|(?:cups?|tsp|tbsp|tea\w*|table\w*|of|inch|in|lbs?|oz|pounds?|miles?|hours?|the|an?)\b))(?=\s*(?:[(（]?(?:周|星期)|\s|[:：]\s*\D))/, (all, lead: string, a: string, b: string) => (Number(a) >= 1 && Number(a) <= 12 && Number(b) <= 31 ? `${lead}${a}月${b}日` : Number(a) <= 31 && Number(b) <= 12 ? `${lead}${b}月${a}日` : all));
/** The first day written in a line. `over`: how many days ago a day without a year may be before next year's is meant. */
export function dateIn(line: string, today: string, over = LAST_YEAR_AFTER): string | null {
  const whole = WHOLE.exec(line = inDigits(line));
  if (whole) return dayOf(Number(whole[1]), Number(whole[2]), Number(whole[3]), today, over);
  // "20270305", and "31/12/2026" or "12/31/2026" where one of the two can only be the day (plan-2.1.md K534); "3/5/2027" may be either.
  const run = /(?<![\w.-])(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?![\w-]|\.\d)/.exec(line);
  if (run) return dayOf(Number(run[1]), Number(run[2]), Number(run[3]), today, over);
  const turned = /(?<![\d/.-])(\d{1,2})([/.-])(\d{1,2})\2(20\d{2})(?!\d)/.exec(line);
  if (turned) { const [p, q] = [Number(turned[1]), Number(turned[3])]; return p > 12 || p === q ? dayOf(Number(turned[4]), q, p, today, over) : q > 12 ? dayOf(Number(turned[4]), p, q, today, over) : null; }
  const short = SHORT.exec(line);
  if (short) return dayOf(undefined, Number(short[1]), Number(short[2]), today, over);
  const month = (s: string) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1;
  const [a, b] = [MONTH_FIRST.exec(line), DAY_FIRST.exec(line)];
  // "6th Jan 5.30pm": the month's day stands before it, and the five is an hour.
  if (a && !(b && b.index < a.index)) return dayOf(a[3] ? Number(a[3]) : undefined, month(a[1]), Number(a[2]), today, over);
  return b ? dayOf(b[3] ? Number(b[3]) : undefined, month(b[2]), Number(b[1]), today, over) : null;
}
/** Only a time that is plainly one (plan-2.1.md K475): "下午3点", "3点半", "14:00", "3 p.m."; "以下3点" counts things. */
const CLOCK = /(?<![\d:])\d{1,2}[:：][0-5]\d(?![\d:])|\b\d{1,2}\s*[ap]m\b|(?:凌晨|早上|上午|中午|下午|傍晚|晚上|夜里)\s*(?:\d{1,2}|[一二两三四五六七八九十]{1,2})\s*点|\d{1,2}\s*点(?:半|整|钟|[一三]刻|[0-5]?\d\s*分)/i;
function timeIn(line: string): string | undefined {
  const words = line.replace(/\b([ap])\.\s?m\b\.?/gi, '$1m');
  return CLOCK.test(words) ? timeSaid(words) ?? undefined : undefined;
}

/**
 * The lines with a day from today on, and the boxes not ticked. A line that is only a day is a heading: the lines under it, up to the
 * next day, are that day's when they have a time.
 */
export function datesIn(lines: readonly string[], today: string): DateIn[] {
  const found = new Map<string, DateIn>();
  const put = (d: DateIn) => { const text = d.text.replace(/\s+/g, ' ').trim().slice(0, TEXT_MOST); if (text) found.set(`${d.due ?? ''}|${d.at ?? ''}|${text}`, { ...d, text }); };
  let heading: string | null = null;
  for (const line of lines) {
    const box = BOX.exec(line)?.[1];
    const day = dateIn(line, today);
    const at = timeIn(line);
    if (day) heading = day;
    const bare = day && inDigits(line).replace(WHOLE, '').replace(SHORT, '').replace(MONTH_FIRST, '').replace(DAY_FIRST, '').replace(/星期.|周.|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?/gi, '').replace(/[^\p{L}\p{N}]/gu, '').length < 2;
    if (bare) continue;
    const due = day ?? (at && heading ? heading : null);
    if (due && due >= today) put({ text: box ?? line, due, ...(at ? { at } : {}) });
    else if (box && !due) put({ text: box });
  }
  return [...found.values()].sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9') || (a.at ?? '').localeCompare(b.at ?? '')).slice(0, DATES_MOST);
}
