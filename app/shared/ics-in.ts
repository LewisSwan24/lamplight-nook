import { nextDue, type NoteEvery } from './desk';
import { fixedOn, type Fixed } from './weekly';
import { timeOk } from './when';
import { instantIn, zoneNamed, zoneOk } from './zones';

/**
 * What is in someone else's calendar file (plan-2.1.md K137; iCalendar, RFC 5545): what each thing is called, its day and
 * time on this computer's clock, and whether it comes round. Only what is still to come. Pure.
 */
export type Entry = { title: string; day: string; at?: string; every?: NoteEvery; /** One for the weekly times (plan-2.1.md K461); `day` is then the next it comes. */ weekly?: Fixed };
export const ENTRIES_MAX = 300;
const two = (n: number) => String(n).padStart(2, '0');
const local = (d: Date) => ({ day: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, at: `${two(d.getHours())}:${two(d.getMinutes())}` });
const words = (s: string) => s.replace(/\\([nN,;\\])/g, (_, c: string) => (c === 'n' || c === 'N' ? ' ' : c)).replace(/\s+/g, ' ').trim();
const EVERY: Record<string, NoteEvery> = { DAILY: 'day', WEEKLY: 'week', MONTHLY: 'month', YEARLY: 'year' };

/** 20270103, 20270103T150000 or 20270103T070000Z, with the zone it is in when it names one this computer knows. */
function when(value: string, zone?: string): { day: string; at?: string } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const day = `${m[1]}-${m[2]}-${m[3]}`;
  if (Number.isNaN(Date.parse(`${day}T00:00:00Z`))) return null;
  if (!m[4]) return { day };
  const at = `${m[4]}:${m[5]}`;
  if (!timeOk(at)) return null;
  if (m[7]) return local(new Date(`${day}T${at}:00Z`));
  return zoneOk(zone) ? local(new Date(instantIn(zone, day, at))) : { day, at };
}
/** Repeats a note can follow: every one, on the day itself. Anything finer is taken as the one day it starts on. */
function repeats(rule: string, today: string): { every?: NoteEvery; over?: boolean } {
  const of = Object.fromEntries(rule.toUpperCase().split(';').map((p) => p.split('=') as [string, string]));
  const until = of.UNTIL ? `${of.UNTIL.slice(0, 4)}-${of.UNTIL.slice(4, 6)}-${of.UNTIL.slice(6, 8)}` : '';
  if (until && until < today) return { over: true };
  const plain = (!of.INTERVAL || of.INTERVAL === '1') && !of.COUNT && !until && !/[,\d]/.test(of.BYDAY ?? '') && !of.BYSETPOS;
  return { every: plain ? EVERY[of.FREQ] : undefined };
}

/** An event as it stands in the file. `off`: called off, or a day of a row that is told elsewhere. */
type Raw = { title?: string; day?: string; at?: string; end?: { day: string; at?: string }; long?: number; rule?: string; /** How many days this computer's clock is ahead of the one it was written by. */ shift: number; uid?: string; not: string[]; instead?: string; off?: boolean; /** The hour where it was written, and the zone. */ there?: { at: string; zone: string } };
const DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const DAY_MS = 86_400_000;
const plus = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const between = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
const weekday = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
/** One that comes round, at the hour it has here on `day`: an hour off from where it began when one of the two places has changed its clocks since. */
function asOn(e: Raw, day: string): Raw {
  if (!e.there || !e.at) return e;
  const by = minutes(local(new Date(instantIn(e.there.zone, plus(day, -e.shift), e.there.at))).at) - minutes(e.at);
  const moved = (t: string) => { const m = minutes(t) + by; return m >= 0 && m < 1440 ? `${two(Math.floor(m / 60))}:${two(m % 60)}` : t; };
  return by && Math.abs(by) <= 120 ? { ...e, at: moved(e.at), ...(e.end?.at ? { end: { ...e.end, at: moved(e.end.at) } } : {}) } : e;
}
/** When it is over on the day it begins: midnight at the latest, an hour on when nothing is said. */
function endOf(e: Raw): string {
  if (e.end?.at && e.end.day === e.day && e.end.at > e.at!) return e.end.at;
  const [h, m] = e.at!.split(':').map(Number);
  const to = h * 60 + m + (e.long ?? 60);
  return e.end?.at && e.end.day > e.day! || to >= 1440 ? '23:59' : `${two(Math.floor(to / 60))}:${two(to % 60)}`;
}
/** A class or a meeting that comes on set days of the week for a term: too fine for a note, and just what the weekly times are for (plan-2.1.md K461). */
function weeklyOf(e: Raw): Fixed | null {
  const of = Object.fromEntries((e.rule ?? '').toUpperCase().split(';').map((p) => p.split('=') as [string, string]));
  const named = of.BYDAY ? of.BYDAY.split(',').map((d) => DAYS.indexOf(d)) : of.FREQ === 'DAILY' ? [0, 1, 2, 3, 4, 5, 6] : [];
  if (!e.at || (of.FREQ !== 'WEEKLY' && of.FREQ !== 'DAILY') || (of.INTERVAL && of.INTERVAL !== '1') || named.includes(-1) || of.BYSETPOS || of.BYMONTH) return null;
  const days = named.length ? [...new Set(named.map((d) => (d + e.shift + 7) % 7))].sort() : [weekday(e.day!)];
  let until = of.UNTIL ? when(of.UNTIL)?.day : undefined;
  if (of.COUNT) for (let [n, day] = [Number(of.COUNT), e.day!]; n > 0 && n < 1000; day = plus(day, 1)) if (days.includes(weekday(day))) { n--; until = day; }
  const off = [...new Set(e.not)].filter((d) => days.includes(weekday(d))).sort();
  return { days, at: e.at, to: endOf(e), text: e.title!, from: e.day!, ...(until ? { until } : {}), ...(off.length ? { off } : {}) };
}
/** The same thing at the same hour of the same weekday, written out week by week as many timetables are: one of the weekly times. */
const ROW = 4;
function rowsOf(all: Raw[]): { rows: Fixed[]; rest: Raw[] } {
  const groups = new Map<string, Raw[]>();
  for (const e of all) if (e.at && !e.rule) { const key = `${e.title}|${e.at}|${endOf(e)}|${weekday(e.day!)}`; groups.set(key, [...(groups.get(key) ?? []), e]); }
  const rows: Fixed[] = [];
  const taken = new Set<Raw>();
  for (const g of groups.values()) {
    const on = [...new Set(g.map((e) => e.day!))].sort();
    const weeks = between(on[0], on.at(-1)!) / 7 + 1;
    // Most weeks of the stretch, or it is a few meetings that happen to fall alike.
    if (on.length < ROW || on.length * 2 < weeks) continue;
    const off = Array.from({ length: weeks }, (_, i) => plus(on[0], i * 7)).filter((d) => !on.includes(d));
    rows.push({ days: [weekday(on[0])], at: g[0].at!, to: endOf(g[0]), text: g[0].title!, from: on[0], until: on.at(-1)!, ...(off.length ? { off } : {}) });
    g.forEach((e) => taken.add(e));
  }
  return { rows, rest: all.filter((e) => !taken.has(e)) };
}

function rawIn(file: string): Raw[] {
  const out: Raw[] = [];
  let now: Raw | null = null;
  let alarm = false;
  // A line that begins with a space goes on from the one before.
  for (const line of file.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n')) {
    const cut = /^([A-Z-]+)((?:;(?:[^":;]|"[^"]*")*)*):(.*)$/i.exec(line);
    if (!cut) continue;
    const [name, params, value] = [cut[1].toUpperCase(), cut[2], cut[3].trim()];
    const zone = zoneNamed(/;TZID="?([^";]+)"?/i.exec(params)?.[1]);
    if (name === 'BEGIN' && value === 'VEVENT') { now = { shift: 0, not: [] }; alarm = false; }
    else if (!now) continue;
    else if (name === 'BEGIN' || (name === 'END' && value !== 'VEVENT')) alarm = name === 'BEGIN';
    else if (alarm) continue;
    else if (name === 'SUMMARY') now.title = words(value);
    else if (name === 'UID') now.uid = value;
    else if (name === 'DTSTART') {
      const at = when(value, zone);
      if (at) Object.assign(now, at, { shift: between(`${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`, at.day) });
      const [clock, of] = [/T(\d{2})(\d{2})/.exec(value), /Z$/.test(value) ? 'UTC' : zone];
      if (clock && zoneOk(of)) now.there = { at: `${clock[1]}:${clock[2]}`, zone: of };
    } else if (name === 'DTEND') now.end = when(value, zone) ?? undefined;
    else if (name === 'DURATION') { const d = /^PT(?:(\d+)H)?(?:(\d+)M)?/.exec(value); if (d) now.long = Number(d[1] ?? 0) * 60 + Number(d[2] ?? 0) || undefined; }
    else if (name === 'RRULE') now.rule = value;
    else if (name === 'EXDATE') now.not.push(...value.split(',').flatMap((v) => when(v, zone)?.day ?? []));
    // One day of a row of them that was moved: a thing of its own, and the row goes without that day.
    else if (name === 'RECURRENCE-ID') now.instead = when(value, zone)?.day;
    else if (name === 'STATUS' && value.toUpperCase() === 'CANCELLED') now.off = true;
    else if (name === 'END') { out.push(now); now = null; }
  }
  for (const e of out) if (e.instead) out.find((x) => x.uid === e.uid && x.rule)?.not.push(e.instead);
  return out.filter((e) => e.title && e.day && !e.off);
}

/** A rule no note can follow, such as every second week or the first Tuesday, taken day by day (plan-2.1.md K482): the next days it comes. */
const NEXT = 10;
const AHEAD = 190;
function comesOn(e: Raw, today: string): string[] {
  const of = Object.fromEntries((e.rule ?? '').toUpperCase().split(';').map((p) => p.split('=') as [string, string]));
  const start = e.day!;
  const every = Math.max(1, Number(of.INTERVAL) || 1);
  const until = of.UNTIL ? when(of.UNTIL)?.day : undefined;
  const by = (of.BYDAY ?? '').split(',').flatMap((d) => { const m = /^([+-]?\d+)?(MO|TU|WE|TH|FR|SA|SU)$/.exec(d); return m ? [{ nth: Number(m[1] ?? 0), day: (DAYS.indexOf(m[2]) + e.shift + 7) % 7 }] : []; });
  const dates = (of.BYMONTHDAY ?? '').split(',').filter(Boolean).map(Number);
  const months = (of.BYMONTH ?? '').split(',').filter(Boolean).map(Number);
  const places = (of.BYSETPOS ?? '').split(',').filter(Boolean).map(Number);
  const lastOf = (d: string) => new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)), 0)).getUTCDate();
  const monday = (d: string) => plus(d, -weekday(d));
  const fits = (d: string): boolean => {
    const [n, last] = [Number(d.slice(8)), lastOf(d)];
    const apart = (Number(d.slice(0, 4)) - Number(start.slice(0, 4))) * 12 + Number(d.slice(5, 7)) - Number(start.slice(5, 7));
    if (months.length && !months.includes(Number(d.slice(5, 7)))) return false;
    if (dates.length && !dates.includes(n) && !dates.includes(n - last - 1)) return false;
    const named = by.length > 0 && by.some((b) => b.day === weekday(d) && (!b.nth || b.nth === Math.ceil(n / 7) || b.nth === -Math.ceil((last - n + 1) / 7)));
    if (by.length && !named) return false;
    if (of.FREQ === 'DAILY') return between(start, d) % every === 0;
    if (of.FREQ === 'WEEKLY') return between(monday(start), monday(d)) / 7 % every === 0 && (by.length > 0 || weekday(d) === weekday(start));
    if (of.FREQ === 'MONTHLY') return apart % every === 0 && (by.length > 0 || dates.length > 0 || n === Number(start.slice(8)));
    return of.FREQ === 'YEARLY' && Number(d.slice(0, 4)) - Number(start.slice(0, 4)) >= 0 && (Number(d.slice(0, 4)) - Number(start.slice(0, 4))) % every === 0
      && (months.length > 0 || d.slice(5, 7) === start.slice(5, 7)) && (by.length > 0 || dates.length > 0 || n === Number(start.slice(8)));
  };
  // "The last weekday of the month": of those that fit in a month, the first, the last and so on.
  const placed = (d: string) => { if (!places.length) return true; const all = Array.from({ length: lastOf(d) }, (_, i) => `${d.slice(0, 8)}${two(i + 1)}`).filter(fits); const i = all.indexOf(d); return places.some((p) => (p > 0 ? p - 1 : all.length + p) === i); };
  const out: string[] = [];
  const end = plus(today > start ? today : start, of.FREQ === 'YEARLY' ? 370 * every : AHEAD);
  // Without a count nothing before today matters.
  for (let [d, n] = [of.COUNT || start > today ? start : today, 0]; d <= end && (!until || d <= until) && out.length < NEXT; d = plus(d, 1)) {
    if (!fits(d) || !placed(d)) continue;
    if (of.COUNT && ++n > Number(of.COUNT)) break;
    if (d >= today && !e.not.includes(d)) out.push(d);
  }
  return out;
}

export function entriesIn(file: string, today: string): Entry[] {
  const out: Entry[] = [];
  // Its next day from today on, if there is one.
  const put = (f: Fixed) => {
    const first = f.from! > today ? f.from! : today;
    const day = Array.from({ length: 371 }, (_, i) => plus(first, i)).find((d) => fixedOn([f], d).length);
    if (day) out.push({ title: f.text, day, at: f.at, weekly: f });
  };
  const { rows, rest } = rowsOf(rawIn(file));
  rows.forEach(put);
  for (const x of rest) {
    const e = x.rule && x.day! < today ? asOn(x, today) : x;
    const { title, day, at, rule } = e as Raw & { title: string; day: string };
    const r = rule ? repeats(rule, today) : {};
    if (r.over) continue;
    const weekly = r.every && !e.not.length ? null : weeklyOf(e);
    if (weekly) { put(weekly); continue; }
    if (rule && (!r.every || e.not.length)) {
      for (const d of comesOn(e, today)) out.push({ title, day: d, ...(at ? { at } : {}) });
      continue;
    }
    if (day < today && !r.every) continue;
    out.push({ title, day: day < today ? nextDue(day, r.every!, yesterday(today)) : day, ...(at ? { at } : {}), ...(r.every ? { every: r.every } : {}) });
  }
  return out.sort((a, b) => a.day.localeCompare(b.day) || (a.at ?? '').localeCompare(b.at ?? '')).slice(0, ENTRIES_MAX);
}
const yesterday = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
