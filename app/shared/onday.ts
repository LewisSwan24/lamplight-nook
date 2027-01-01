import { isOver } from './applied';
import { stillOpen } from './bookings';
import { emptyReceipts } from './receipts';
import { emptyWorktime } from './worktime';
import { toGo } from './visits';
import { dueIn } from './chores';
import { nextOf } from './counts';
import type { Desk } from './desk';
import { nextDay, type Due } from './dues';
import { birthdayIn } from './people';
import { withFixed } from './weekly';

/** Everything on the desk that has a day (plan-2.1.md K399), for the calendar, the printed month and the calendar file alike. Pure. */
export const ON_DAY = ['birth', 'count', 'project', 'bill', 'aim', 'letter', 'chore', 'booking', 'applied', 'visit', 'plan'] as const;
export type OnDay = { kind: (typeof ON_DAY)[number]; text: string; /** From and to, for what has hours. */ time?: string };
/** A bill falls on the day it is due, and if it comes again, on every later turn of it. */
function billOn(d: Due, day: string): boolean {
  if (day < d.day || !d.every) return day === d.day;
  let at = d.day;
  for (let i = 0; i < 600 && at < day; i++) at = nextDay({ ...d, day: at });
  return at === day;
}
/** The desk as a phone may ask about it: what says it stays on this computer does, and the homework, with the children's names, unless that phone was let see it. */
export const forAfar = (desk: Desk, school = false, numbers = false): Desk => ({ ...desk, visits: [], applied: [], pills: [], ...(numbers ? {} : { gauges: [] }), ...(school ? {} : { homework: [], schoolBag: [] }) });
/** The desk by which a line from a phone is understood: whose order it was, what is owed and for whom one works is not told there. */
export const forLines = (desk: Desk, school = false): Desk => ({ ...forAfar(desk, school), bookings: [], receipts: emptyReceipts(), worktime: emptyWorktime() });
export function onDay(desk: Desk, day: string, today: string, titles: ReadonlyMap<string, string>): OnDay[] {
  const of = (kind: OnDay['kind'], texts: readonly string[]): OnDay[] => texts.map((text) => ({ kind, text }));
  return [
    ...of('birth', desk.people.filter((p) => birthdayIn(p, day) === 0).map((p) => p.name)),
    ...of('count', desk.counts.filter((c) => nextOf(c, day) === day).map((c) => c.name)),
    ...of('project', Object.entries(desk.dues).flatMap(([id, d]) => (d === day && titles.has(id) ? [titles.get(id)!] : []))),
    ...of('bill', desk.bills.filter((b) => billOn(b, day)).map((b) => b.text)),
    ...of('aim', desk.aims.filter((a) => a.by === day).map((a) => a.name)),
    ...of('letter', desk.later.some((l) => !l.read && l.open === day) ? [''] : []),
    // One that is late stands on today.
    ...of('chore', day < today ? [] : desk.chores.filter((c) => { const left = dueIn(c, today); return day === today ? left <= 0 : dueIn(c, day) === 0; }).map((c) => c.name)),
    ...desk.applied.filter((a) => a.next?.day === day && !isOver(a)).map((a) => ({ kind: 'applied' as const, text: `${a.next!.at ? `${a.next!.at} ` : ''}${[a.where, a.post].filter(Boolean).join(' \u00B7 ')}` })),
    ...toGo(desk.visits, day).filter((v) => v.next!.day === day).map((v) => ({ kind: 'visit' as const, text: `${v.next!.at ? `${v.next!.at} ` : ''}${[v.who, v.where].filter(Boolean).join(' \u00B7 ')}` })),
    ...stillOpen(desk.bookings).filter((b) => b.day === day || (b.weekly && day > b.day && (Date.parse(day) - Date.parse(b.day)) % (7 * 86_400_000) === 0)).map((b) => ({ kind: 'booking' as const, text: `${b.at ? `${b.at} ` : ''}${b.who} \u00B7 ${b.what}` })),
    // The hours every week are only in the plan of a day once it has come.
    ...(day > today ? withFixed(desk.plan[day] ?? [], desk.weekly.list, day) : desk.plan[day] ?? []).map((b) => ({ kind: 'plan' as const, text: b.text, time: `${b.at}\u2013${b.to}` })).sort((a, b) => a.time.localeCompare(b.time)),
  ];
}
