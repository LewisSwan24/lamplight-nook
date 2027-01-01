import { everyWeek, owed, phoneOf, stillOpen, type Booking } from './bookings';
import { daysTo } from './dues';
import { fill, strings } from './i18n';
import { dayName } from './schoolday';
import { tellBooking } from './tell';

/** Who comes for what, as a phone at the counter has it (D37). `take`: what to say yes to as it goes over the counter, with the money still to ask for. */
export type Pickup = { id: string; name: string; small: string; take: string; /** The number they left, and what to write to them (D40). */ tel?: string; words?: string };
export type Pickups = { title: string; list: Pickup[] }[];
const B = strings.ui.bookings;
/** What was not come for on its day, today, and tomorrow, which has to be made ready. Pure. */
export function pickupsFor(all: readonly Booking[], today: string, money: (sum: number) => string): Pickups {
  const groups = new Map<string, Pickup[]>();
  for (const b of stillOpen(all)) {
    const n = daysTo(b.day, today);
    if (n > 1) continue;
    const left = owed(b);
    const title = n < 0 ? fill(B.late, { day: dayName(b.day), n: -n }) : fill(n ? B.tomorrow : B.today, { day: dayName(b.day) });
    const tel = phoneOf(b.note);
    const row = {
      id: b.id, name: [b.at, b.who, b.what].filter(Boolean).join(' '),
      small: [left === null ? (b.paid ? fill(B.paidOnly, { sum: money(b.paid) }) : '') : !left ? B.settled : b.paid ? fill(B.owes, { paid: money(b.paid), sum: money(left) }) : fill(B.owesAll, { sum: money(left) }), b.weekly ? everyWeek(b.day) : '', b.note].filter(Boolean).join(' \u00B7 '),
      take: left ? fill(B.farTakePaid, { sum: money(left) }) : B.farTake, ...(tel ? { tel, words: tellBooking(b, today) } : {}),
    };
    groups.set(title, [...(groups.get(title) ?? []), row]);
  }
  return [...groups].map(([title, list]) => ({ title, list }));
}
