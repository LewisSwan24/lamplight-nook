import { BLOCK_CHARS, BLOCKS_MAX, readBlocks, type Block } from './dayplan';

/** What comes at the same time every week (plan-2.1.md K363), put into the plan of the day when the day comes. Pure. */
export type Fixed = { /** 0 for Monday. */ days: number[]; at: string; to: string; text: string; ring?: true; /** The last day it comes, for a term or a course. */ until?: string; /** The first, and the days between that it stays away (plan-2.1.md K461). */ from?: string; off?: string[] };
export const OFF_MOST = 60;
export type Weekly = { list: Fixed[]; /** The day it was last put into the plan. */ on?: string };
export const WEEKLY_MOST = 60;
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export const readFixedTimes = (v: unknown): Fixed[] => (Array.isArray(v) ? v : []).flatMap((f): Fixed[] => {
  const [b] = readBlocks([f]);
  const days = [...new Set((Array.isArray(f?.days) ? f.days : []).filter((d: unknown): d is number => Number.isInteger(d) && (d as number) >= 0 && (d as number) < 7))].sort() as number[];
  return b && days.length ? [{ days, at: b.at, to: b.to, text: b.text, ...(b.ring ? { ring: true as const } : {}), ...(dayOk(f.until) ? { until: f.until } : {}), ...(dayOk(f.from) ? { from: f.from } : {}), ...(Array.isArray(f.off) && f.off.some(dayOk) ? { off: f.off.filter(dayOk).slice(0, OFF_MOST) } : {}) }] : [];
}).sort((a, b) => a.days[0] - b.days[0] || a.at.localeCompare(b.at)).slice(0, WEEKLY_MOST);
export const readWeekly = (v: unknown): Weekly => { const w = (v && typeof v === 'object' ? v : {}) as Partial<Weekly>; return { list: readFixedTimes(w.list), ...(dayOk(w.on) ? { on: w.on } : {}) }; };

const weekday = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
/** What comes on that day. */
export const fixedOn = (list: readonly Fixed[], day: string): Block[] => list.filter((f) => f.days.includes(weekday(day)) && (!f.until || day <= f.until) && (!f.from || day >= f.from) && !f.off?.includes(day)).map(({ at, to, text, ring }) => ({ at, to, text, ...(ring ? { ring } : {}) }));
/** A day's plan with them in it; one there already, by its time and its words, is not put in twice. */
export const withFixed = (plan: readonly Block[], list: readonly Fixed[], day: string): Block[] => [...plan, ...fixedOn(list, day).filter((f) => !plan.some((b) => b.at === f.at && b.text === f.text))].slice(0, BLOCKS_MAX);

const HAN: Record<string, number> = { 一: 0, 二: 1, 三: 2, 四: 3, 五: 4, 六: 5, 日: 6, 天: 6 };
const EN = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const HOURS: Record<string, number> = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12 };
/** One end of a span: the part of the day, the hour, how the minutes are joined on, the minutes, am or pm. */
const END = '(凌晨|清晨|早上|早晨|上午|中午|下午|傍晚|晚上|夜里|晚)?\\s*(\\d{1,2}|十[一二]?|[一二两三四五六七八九])\\s*(?:([:点时.])\\s*(\\d{2}(?!\\d)|半)?\\s*分?)?\\s*(?:([ap])\\.?m\\b\\.?)?';
/** "9:00-10:30", "2-3:30pm", "下午2点半到4点". */
const SPAN = new RegExp('(?<![\\d第:.])' + END + '\\s*(?:[-\\u2010-\\u2015~]+|到|至|\\bto\\b|\\buntil\\b)\\s*' + END + '(?![\\d节周月日号])', 'gi');
const DAY_EN = '(?:mon|tues?|wed(?:nes|s)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:days?)?';
const DAYS = new RegExp('每?(?:周|星期|礼拜)([一二三四五六日天]+(?:\\s*[、,\\/]\\s*[一二三四五六日天](?![\\u4e00-\\u9fff]))*)(?:\\s*(?:到|至|[-~\\u2010-\\u2015])\\s*(?:周|星期|礼拜)?([一二三四五六日天]))?'
  + `|\\b(${DAY_EN})\\b(?:\\s*(?:[-~\\u2010-\\u2015]|\\bto\\b|\\bthrough\\b)\\s*(${DAY_EN})\\b)?|(工作日|\\bweekdays?\\b)|(周末|\\bweekends?\\b)|(每天|\\bevery ?day\\b|\\bdaily\\b)`, 'gi');
const through = (a: number, b: number) => Array.from({ length: ((b - a + 7) % 7) + 1 }, (_, i) => (a + i) % 7);
const enDay = (s: string) => EN.indexOf(s.slice(0, 3).toLowerCase());
const daysOf = (m: RegExpMatchArray): number[] => {
  if (m[1]) {
    const said = [...m[1]].filter((c) => c in HAN).map((c) => HAN[c]);
    return m[2] ? [...said.slice(0, -1), ...through(said.at(-1)!, HAN[m[2]])] : said;
  }
  if (m[3]) return m[4] ? through(enDay(m[3]), enDay(m[4])) : [enDay(m[3])];
  return m[5] ? [0, 1, 2, 3, 4] : m[6] ? [5, 6] : [0, 1, 2, 3, 4, 5, 6];
};
/** Every day of the week named in some words, "周一到周三" and "Mon-Wed" with the days between, 0 for Monday. */
export const daysNamed = (text: string): number[] => [...new Set([...text.matchAll(DAYS)].flatMap(daysOf))].sort();
/** What stands before the days when a line ends on them, "读书 周一三五" or "Read Mon Wed Fri"; null when it does not. */
export function beforeDays(text: string): string | null {
  const first = [...text.matchAll(DAYS)][0];
  if (!first?.index || !/^[\s,，、&\/]*(?:and[\s,]*)*$/i.test(text.slice(first.index).replace(DAYS, ' '))) return null;
  return text.slice(0, first.index).replace(/[\s,，:：]*(?:\b(?:on|every)\s*)?$/i, '') || null;
}
const HALF = 12 * 60;
/** Both ends of a span in minutes; what was said of one end, morning or afternoon, goes for the other as far as that makes sense. */
function spanOf(m: RegExpMatchArray): [number, number] | null {
  const end = (part?: string, hour = '', min?: string, half?: string) => {
    const h = HOURS[hour] ?? Number(hour);
    const mins = min === '半' ? 30 : Number(min ?? 0);
    // Twelve at night is the end of the day, and one or two at night are the small hours.
    const night = !half && /晚上|夜里|^晚$/.test(part ?? '');
    const late = half ? half.toLowerCase() === 'p' : night ? h > 4 : part ? (part === '中午' ? h < 10 : /下午|傍晚/.test(part)) : null;
    return h > 24 || mins > 59 ? null : { h: half ? h % 12 : night && h === 12 ? 24 : h, mins, late };
  };
  const [a, b] = [end(m[1], m[2], m[4], m[5]), end(m[6], m[7], m[9], m[10])];
  if (!a || !b) return null;
  const at = (x: { h: number; mins: number }, late: boolean | null) => (x.h + (late && x.h < 12 ? 12 : 0)) * 60 + x.mins;
  // "2点到4点" and "2:00-3:30" are after noon as people say them; whoever means the small hours writes 02:00.
  const spoken = a.late === null && b.late === null && a.h >= 1 && a.h <= (m[3] === '\u70B9' || m[8] === '\u70B9' ? 6 : 5) && !/^0/.test(m[2]);
  if (spoken && (m[3] || m[8])) a.late = true;
  let to = at(b, b.late ?? a.late);
  // "11-1pm" begins in the morning, "2-3:30pm" does not.
  const start = a.late === null && b.late !== null ? (at(a, b.late) < to ? at(a, b.late) : at(a, false)) : at(a, a.late);
  if (to <= start && b.late === null && b.h <= 12 && to + HALF > start && to + HALF <= 2 * HALF) to += HALF;
  // "晚上11点到1点" ends at one in the night.
  else if (to <= start && b.late === null && b.h < 12 && to >= HALF) to -= HALF;
  return start >= 2 * HALF || to > 2 * HALF || start === to ? null : [start, to];
}
const clock = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
/** Said of the week and not of the day: it stays with the words, as 单周 and 隔周 do. */
const OTHER = new RegExp(`\\bevery (?:other|second)\\s+(?=${DAY_EN}\\b)`, 'i');
/** What is left when the days and the hours are taken out, without loose commas, or an "every" or "on" by itself. */
export const bare = (s: string) => s.replace(/^(?:[\s,、:;|&+(/)-]|(?:and|on|every|each|from|at)(?=\s|$)|[和与及每](?=\s|$))+/i, '').replace(/(?:[\s,、:;|&+(/-]|\b(?:and|on|every|each|from|at)(?=\s|$)|(?<=\s)[和与及每](?=\s|$))+$/i, '').trim();
/**
 * Written lines, one to a line: "周一、周三 9:00-10:30 高数", "Maths Mon-Fri 9-10:30am" (plan-2.1.md K481). A line with no day of
 * its own goes with the day above. What runs past midnight is two: to the end of the day, and from the beginning of the next.
 * `left` is what was not understood.
 */
export function fixedLines(text: string): { got: Fixed[]; left: string[] } {
  let days: number[] = [];
  const left: string[] = [];
  const got = text.split('\n').flatMap((raw): Fixed[] => {
    const line = raw.normalize('NFKC').trim().replace(OTHER, '');
    if (!line) return [];
    // "3-4节" and "1-16周" are no hours; two bare numbers are, when nothing plainer is there.
    const spans = [...line.matchAll(SPAN)].flatMap((m) => { const s = spanOf(m); return s ? [{ m, s, plain: [1, 3, 5, 6, 8, 10].some((i) => m[i]) }] : []; });
    const span = spans.find((x) => x.plain) ?? spans[0];
    const [head, tail] = span ? [line.slice(0, span.m.index), line.slice(span.m.index! + span.m[0].length)] : [line, ''];
    const inHead = [...head.matchAll(DAYS)];
    // After the hours a day counts when it stands right there, or when there is none to go by.
    const inTail = inHead.length ? [] : [...tail.matchAll(DAYS)].filter((m) => !days.length || !bare(tail.slice(0, m.index)));
    const found = [...inHead, ...inTail].flatMap(daysOf);
    if (found.length) days = found;
    const words = [inHead.length ? head.replace(DAYS, ' ') : head, inTail.length ? tail.replace(DAYS, ' ') : tail].map(bare).filter(Boolean).join(' ').replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').trim() + (OTHER.test(raw) ? ' (every other week)' : '');
    if (!span) {
      if (!found.length || words) left.push(raw.trim());
      return [];
    }
    const [at, to] = span.s;
    const of = (on: number[], a: number, b: number) => ({ days: on, at: clock(a), to: clock(Math.min(b, 2 * HALF - 1)), text: [...words].slice(0, BLOCK_CHARS).join('') });
    const read = readFixedTimes(at < to ? [of(days, at, to)] : [of(days, at, 2 * HALF), ...(to ? [of(days.map((d) => (d + 1) % 7), 0, to)] : [])]);
    if (!read.length) left.push(raw.trim());
    return read;
  });
  return { got, left };
}
/** One span of hours in a line, said plainly ("下午2点到4点", "2-3pm"), and the words on either side of it. None that runs past midnight. */
export function spanIn(text: string): { at: string; to: string; rest: string } | null {
  const line = text.normalize('NFKC');
  for (const m of line.matchAll(SPAN)) {
    const s = [1, 3, 5, 6, 8, 10].some((i) => m[i]) ? spanOf(m) : null;
    if (s && s[0] < s[1] && s[1] < 2 * HALF) return { at: clock(s[0]), to: clock(s[1]), rest: `${line.slice(0, m.index)} ${line.slice(m.index + m[0].length)}` };
  }
  return null;
}
export const fixedIn = (text: string): Fixed[] => fixedLines(text).got;
