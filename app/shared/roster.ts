import { unnumbered } from './namelists';
import { daysNamed } from './weekly';

/** Who is on when (plan-2.1.md K352): shared out evenly, nobody on the days they cannot come, nobody twice in a day. Pure. */
export type Hand = { name: string; /** Days of the week they are never there, 0 for Monday. */ off: number[]; /** And single days, YYYY-MM-DD. */ away: string[] };
export type Shift = { name: string; need: number };
export type Slot = { day: string; shift: number; who: (string | null)[] };
export const [HANDS_MOST, SHIFTS_MOST, DAYS_MOST] = [60, 6, 62];
const DAY = 86_400_000;
const dayAt = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const weekdayOf = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
const ONE_DAY = new RegExp(`(?<!\\d)(\\d{1,2})[/\u6708.-](\\d{1,2})(?!\\d)[\u65E5\u53F7]?|(?<!\\d)(\\d{1,2})\\s*[\u65E5\u53F7]|(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH})(?![a-z])|\\b(${MONTH})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?!\\d)`, 'gi');
/** The single days in what stands after a name: "12/25", "28\u53F7", "28-30\u53F7", "28 Dec", "3 to 5 Jan" (plan-2.1.md K532). */
function awayIn(words: string, from: string): string[] {
  const said = words.replace(/(?<![\d/\u6708])(\d{1,2})\s*(?:-|~|\u2013|\u5230|\u81F3)\s*(\d{1,2})\s*[\u53F7\u65E5]/g, '$1\u53F7\u5230$2\u53F7').replace(new RegExp(`(?<!\\d)(\\d{1,2})\\s*(?:-|~|\u2013|to)\\s*(\\d{1,2})\\s+(${MONTH})(?![a-z])`, 'gi'), '$1 $3 to $2 $3');
  const year = Number(from.slice(0, 4));
  const real = (y: number, m: number, d: number) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null; };
  const found = Array.from(said.matchAll(ONE_DAY), (x) => {
    const m = x[1] ? Number(x[1]) : x[5] || x[6] ? MONTHS.indexOf((x[5] ?? x[6]).slice(0, 3).toLowerCase()) + 1 : 0;
    const d = Number(x[2] ?? x[3] ?? x[4] ?? x[7]);
    // A day earlier in the year than the first one is next year's; one with no month is the next there is.
    const month = Number(from.slice(5, 7));
    const at = m ? [real(year, m, d), real(year + 1, m, d)] : [0, 1, 2].map((n) => real(year + Math.floor((month - 1 + n) / 12), ((month - 1 + n) % 12) + 1, d));
    return { at: x.index, end: x.index + x[0].length, day: at.find((v) => v && v >= from) ?? null };
  });
  return [...new Set(found.flatMap((f, i) => {
    if (!f.day) return [];
    const last = found[i - 1];
    const days = [f.day];
    if (last?.day && last.day < f.day && /^\s*(?:-|~|\u2013|\u5230|\u81F3|to|until|till)\s*$/i.test(said.slice(last.end, f.at))) for (let d = dayAt(last.day, 1), n = 0; d < f.day && n < DAYS_MOST; d = dayAt(d, 1), n++) days.push(d);
    return days;
  }))].sort();
}
/** One to a line, and after the name the days they cannot come: "小王 周三周日 12/25", "Ann, not Wed, 25 Dec is written 12/25". `year` for the days without one. */
export function handsIn(text: string, from: string): Hand[] {
  const seen = new Set<string>();
  return text.split('\n').map(unnumbered).flatMap((line): Hand[] => {
    const m = /^\s*([^\s,\uFF0C\u3001:\uFF1A(\uFF08]+(?:\s+(?!(?:not|no|off|except|away|out|on|leave|holiday|busy|can(?:(?:no|')?t)?|cannot|only|just|available|any|every|always|but|works?|weekdays?|weekends?)\b)(?!(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d)(?=[A-Za-z])(?!(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\b)[^\s,\uFF0C:\uFF1A(\uFF08]+)*)(.*)$/i.exec(line.replace(/^\s*([\u4e00-\u9fff]{2,4}?)(?=每?周[一二三四五六日天末]|星期|礼拜|\d{1,2}\s*[号日月/]|请假|休息|不|只|仅|除了|工作日|周末)/, '$1 '));
    if (!m) return [];
    // Two of one name are two people (plan-2.1.md K485).
    let name = m[1].trim();
    for (let n = 2; seen.has(name); n++) name = `${m[1].trim()}\uFF08${n}\uFF09`;
    seen.add(name);
    const rest = m[2];
    // "只能周三" and "only Wed" name the days somebody does come.
    const only = /只|仅|\b(?:only|just)\b/i.test(rest);
    const named = daysNamed(rest.replace(/每天|\b(?:every ?day|daily)\b/gi, ' '));
    const off = only && named.length ? [0, 1, 2, 3, 4, 5, 6].filter((d) => !named.includes(d)) : named;
    const dates = awayIn(rest, from);
    const away = only && !named.length && dates.length ? Array.from({ length: DAYS_MOST }, (_, n) => dayAt(from, n)).filter((d) => !dates.includes(d)) : only ? [] : dates;
    return [{ name, off, away }];
  }).slice(0, HANDS_MOST);
}
/** "早班 2、晚班" as shifts, one person where no number is given. */
export const shiftsIn = (text: string): Shift[] => text.split(/[\u3001,\uFF0C;\uFF1B\n]/).flatMap((s): Shift[] => {
  const m = /^\s*(.+?)\s*(\d{1,2})?\s*(?:人|个|名)?\s*$/.exec(s);
  return m && m[1].trim() ? [{ name: m[1].trim().slice(0, 20), need: Math.min(20, Math.max(1, Number(m[2] ?? 1))) }] : [];
}).slice(0, SHIFTS_MOST);

export type RosterAsk = { hands: Hand[]; shifts: Shift[]; from: string; days: number; /** Without Saturdays and Sundays. */ weekdays: boolean; seed: number };
export function rosterOf({ hands, shifts, from, days, weekdays, seed }: RosterAsk): Slot[] {
  let h = (seed + 1) * 2654435761;
  const chance = () => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; };
  const done = new Map(hands.map((p) => [p.name, { all: 0, weekend: 0, last: -9, shift: shifts.map(() => 0) }]));
  const out: Slot[] = [];
  for (let d = 0; d < Math.min(DAYS_MOST, days); d++) {
    const day = dayAt(from, d);
    const w = weekdayOf(day);
    if (weekdays && w > 4) continue;
    const today = new Set<string>();
    // The shift fewest can take is filled first, so that nobody it needs is used up elsewhere.
    for (const [shift, s] of shifts.entries()) {
      const who: (string | null)[] = [];
      for (let k = 0; k < s.need; k++) {
        const can = hands.filter((p) => !today.has(p.name) && !p.off.includes(w) && !p.away.includes(day));
        // Those who have done least; among them, who had longest since, who has done fewest of this one, and fewest weekends.
        const cost = (p: Hand) => { const x = done.get(p.name)!; return x.all * 10 + (d - x.last <= 1 ? 4 : 0) + x.shift[shift] * 1.5 + (w > 4 ? x.weekend * 6 : 0) + chance(); };
        const best = can.map((p) => [cost(p), p] as const).sort((a, b) => a[0] - b[0])[0]?.[1];
        who.push(best?.name ?? null);
        if (!best) continue;
        today.add(best.name);
        const x = done.get(best.name)!;
        x.all++;
        x.last = d;
        x.shift[shift]++;
        if (w > 4) x.weekend++;
      }
      out.push({ day, shift, who });
    }
  }
  return out;
}
export const loads = (slots: readonly Slot[], hands: readonly Hand[]) => hands.map((p) => ({ name: p.name, n: slots.reduce((n, s) => n + s.who.filter((w) => w === p.name).length, 0), weekend: slots.reduce((n, s) => n + (weekdayOf(s.day) > 4 ? s.who.filter((w) => w === p.name).length : 0), 0) }));
/** Whether someone can be put there: not away, and not on already that day. */
export const canTake = (slots: readonly Slot[], hands: readonly Hand[], name: string, day: string): boolean => {
  const p = hands.find((x) => x.name === name);
  return !!p && !p.off.includes(weekdayOf(day)) && !p.away.includes(day) && !slots.some((s) => s.day === day && s.who.includes(name));
};

/** As it was last worked out, with what was changed by hand, on the desk. */
export type Roster = { hands: string; shifts: string; from: string; days: number; weekdays: boolean; slots: Slot[] };
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export function readRoster(v: unknown): Roster | null {
  const r = (v && typeof v === 'object' ? v : {}) as Partial<Roster>;
  if (typeof r.hands !== 'string' || typeof r.shifts !== 'string' || !dayOk(r.from)) return null;
  const shifts = shiftsIn(r.shifts.slice(0, 400));
  return {
    hands: r.hands.slice(0, 6000), shifts: r.shifts.slice(0, 400), from: r.from, days: Math.min(DAYS_MOST, Math.max(1, Math.round(Number(r.days)) || 14)), weekdays: r.weekdays === true,
    slots: (Array.isArray(r.slots) ? r.slots : []).filter((s): s is Slot => !!s && dayOk(s.day) && Number.isInteger(s.shift) && !!shifts[s.shift] && Array.isArray(s.who)).slice(0, DAYS_MOST * SHIFTS_MOST)
      .map((s) => ({ day: s.day, shift: s.shift, who: s.who.slice(0, 20).map((w) => (typeof w === 'string' && w ? w.slice(0, 40) : null)) })),
  };
}
