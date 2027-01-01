import { nextOf, type CountDay } from './counts';
import type { DeskNote, NoteEvery } from './desk';
import { isOver, type Applied } from './applied';
import { stillOpen, type Booking } from './bookings';
import { localDay } from './localday';
import { toGo, type Visit } from './visits';
import type { Due, DueEvery } from './dues';
import type { Person } from './people';
import type { Schedule } from './types';
import type { Plans } from './dayplan';
import { fixedOn, type Fixed } from './weekly';

/**
 * A calendar file (iCalendar, RFC 5545) of what the shop has a day for (plan-2.1.md K58): the notes with a day, the days
 * counted down to and the scheduled commissions, for a phone or another calendar to open. Pure. Ids stay the same from
 * file to file, so opening a later one changes what is there and adds nothing twice.
 */
const RULE: Record<NoteEvery, string> = { day: 'DAILY', week: 'WEEKLY', month: 'MONTHLY', year: 'YEARLY' };
const text = (s: string) => s.replace(/\\/g, '\\\\').replace(/[;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');
const day = (d: string) => d.replaceAll('-', '');
const after = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** No line longer than 75 bytes: the rest goes on the next, after a space. A character is never cut in two. */
function fold(line: string): string {
  const bytes = new TextEncoder();
  let out = '';
  let n = 0;
  for (const ch of line) {
    const size = bytes.encode(ch).length;
    if (n + size > 74) { out += '\r\n '; n = 1; }
    out += ch;
    n += size;
  }
  return out;
}
/** On the clock where it is opened: no zone, as a note for three o'clock means three o'clock. */
const wall = (d: string, time: string) => `${day(d)}T${time.replace(':', '')}00`;
const local = (iso: string) => { const d = new Date(iso); const p = (n: number) => String(n).padStart(2, '0'); return { day: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, time: `${p(d.getHours())}:${p(d.getMinutes())}` }; };

/** The first day from `today` that is that day of the week, 0 for Monday. */
const next = (today: string, weekday: number) => { const t = Date.parse(`${today}T00:00:00Z`); return new Date(t + ((weekday - ((new Date(t).getUTCDay() + 6) % 7) + 7) % 7) * 86_400_000).toISOString().slice(0, 10); };
function lunarDays(c: CountDay, today: string): string[] { const out: string[] = []; for (let from = today; out.length < 5; from = after(out.at(-1)!)) out.push(nextOf(c, from)); return out; }
/** What else has a day (plan-2.1.md K399): birthdays, bills, the days projects are due, and the hours of every week. */
export type AlsoDated = { people: readonly Person[]; bills: readonly Due[]; bookings?: readonly Booking[]; applied?: readonly Applied[]; visits?: readonly Visit[]; projects: readonly { id: string; title: string; day: string }[]; weekly: readonly Fixed[]; /** What stands in the plan of a day by itself (plan-2.1.md K506). */ plan: Plans; /** "{name}" in it is whose birthday it is. */ born: string };
const AGAIN: Record<DueEvery, string> = { week: 'WEEKLY', month: 'MONTHLY', quarter: 'MONTHLY;INTERVAL=3', half: 'MONTHLY;INTERVAL=6', year: 'YEARLY' };
/** Every so many months on the 29th, 30th or 31st: the last day of a month that has none, where a plain rule would leave the month out. */
const monthly = (rule: string, on: number) => (rule.startsWith('MONTHLY') && on > 28 ? `${rule};BYMONTHDAY=${Array.from({ length: on - 27 }, (_, i) => 28 + i).join(',')};BYSETPOS=-1` : rule);
const DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
export function calendarFile(from: { notes: readonly DeskNote[]; counts: readonly CountDay[]; schedules: readonly Schedule[] }, name: string, now: Date, also?: AlsoDated): { text: string; events: number } {
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
  const event = (id: string, title: string, d: string, at?: string, rule?: string, to?: string, not?: readonly string[]) => [
    'BEGIN:VEVENT', `UID:${id}@lamplight-nook`, `DTSTAMP:${stamp}`, `SUMMARY:${text(title)}`,
    ...(at ? [`DTSTART:${wall(d, at)}`, to ? `DTEND:${wall(to < at ? after(d) : d, to)}` : 'DURATION:PT30M'] : [`DTSTART;VALUE=DATE:${day(d)}`, `DTEND;VALUE=DATE:${day(after(d))}`]),
    ...(rule ? [`RRULE:FREQ=${rule}`] : []), ...(at && not?.length ? [`EXDATE:${not.map((x) => wall(x, at)).join(',')}`] : []),
    ...(at ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(title)}`, 'TRIGGER:PT0S', 'END:VALARM'] : []),
    'END:VEVENT'];
  const today = local(now.toISOString()).day;
  const events = [
    ...from.notes.filter((n) => n.due && !n.done).map((n) => event(n.id, n.text, n.due!, n.at, n.every && monthly(RULE[n.every], n.on ?? Number(n.due!.slice(8))))),
    // By the lunar calendar it is another day every year, which no rule can say: the next five are written out.
    ...from.counts.flatMap((c) => (c.lunar ? lunarDays(c, today).map((d, i) => event(`${c.id}-${i}`, c.name, d)) : [event(c.id, c.name, c.day, undefined, c.yearly ? 'YEARLY' : undefined)])),
    ...(also ? [
      ...also.people.flatMap((p) => (p.born ? [event(`b${p.id}`, also.born.replace('{name}', () => p.name), `${p.born === '02-29' ? 2024 : now.getFullYear()}-${p.born}`, undefined, 'YEARLY')] : [])),
      ...also.bills.map((b) => event(b.id, b.text, b.day, undefined, b.every && monthly(AGAIN[b.every], b.on ?? Number(b.day.slice(8))))),
      ...(also.applied ?? []).flatMap((a) => (a.next && !isOver(a) ? [event(a.id, [a.where, a.post].filter(Boolean).join(' \u00B7 '), a.next.day, a.next.at)] : [])),
      ...toGo(also.visits ?? [], localDay(now)).map((v) => event(v.id, [v.who, v.where].filter(Boolean).join(' \u00B7 '), v.next!.day, v.next!.at)),
      ...stillOpen(also.bookings ?? []).map((b) => event(b.id, `${b.who} \u00B7 ${b.what}`, b.day, b.at)),
      ...also.projects.map((p) => event(`d${p.id}`, p.title, p.day)),
      // The hours every week are told once, below, and what is on the board as a note, above.
      ...Object.entries(also.plan).flatMap(([d, list]) => (d < today ? [] : list.filter((b) => !b.done && !fixedOn(also.weekly, d).some((f) => f.at === b.at && f.text === b.text) && !from.notes.some((n) => n.due === d && n.text === b.text)).map((b) => event(`p${day(d)}-${b.at.replace(':', '')}`, b.text, d, b.at, undefined, b.to)))),
      ...also.weekly.map((f, i) => { const first = f.days.map((d) => next(f.from && f.from > today ? f.from : today, d)).sort()[0]; return event(`w${i}`, f.text, first, f.at, `WEEKLY;BYDAY=${f.days.map((d) => DAYS[d]).join(',')}${f.until ? `;UNTIL=${day(f.until)}T235959` : ''}`, f.to, f.off); }),
    ] : []),
    ...from.schedules.filter((s) => s.enabled).map((s) => { const at = local(s.next); return event(`s${s.id}`, s.form.want.split('\n')[0].slice(0, 80), at.day, at.time, s.every.kind === 'weekly' ? 'WEEKLY' : s.every.kind === 'daily' ? 'DAILY' : s.every.kind === 'workdays' ? 'WEEKLY;BYDAY=MO,TU,WE,TH,FR' : s.every.kind === 'monthly' ? `MONTHLY;BYMONTHDAY=${s.every.day === 31 ? -1 : s.every.day}` : undefined); }),
  ];
  return { events: events.length, text: `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lamplight Nook//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${text(name)}`, ...events.flat(), 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n` };
}
