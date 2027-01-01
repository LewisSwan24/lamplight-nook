import type { Applied } from './applied';
import { owed, type Booking } from './bookings';
import { money } from './echo';
import { thingOf, type Homework } from './homework';
import { dateFormat, fill, strings } from './i18n';
import { sumOf, toPay, type Giver, type Receipt } from './receipts';
import { toGet, type Stock } from './stock';
import type { Visit } from './visits';

const dayName = (day: string) => dateFormat({ weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const hello = (who: string) => (who ? fill(strings.ui.tell.hello, { who }) : strings.ui.tell.helloBare);
/** To send to who ordered: before the day that it is written down and when to come, from that day on that it is ready. */
export function tellBooking(b: Booking, today: string): string {
  const T = strings.ui.tell;
  const left = owed(b);
  const when = [dayName(b.day), b.at].filter(Boolean).join(' ');
  return [hello(b.who), fill(b.day > today ? T.booked : T.ready, { what: b.what, when }), left === null ? '' : left ? fill(T.left, { sum: money(b.sum!), left: money(left) }) : T.settled].join('');
}
/** To send to who still owes: which one, how much, and no pressing. */
export const tellOwing = (r: Receipt, giver: Giver): string =>
  [hello(r.to) + fill(strings.ui.tell.owing, { day: dayName(r.day), no: r.no, sum: money(sumOf(r)), left: money(toPay(r)) }), giver.name].filter(Boolean).join('\n');
/** To ask, after two weeks without a word, how it stands. */
export const tellAsking = (a: Applied): string => fill(a.post ? strings.ui.tell.asking : strings.ui.tell.askingBare, { day: dayName(a.day), post: a.post });
/** To whoever brings the goods: what has run low, and how much of it. */
export const tellSupplier = (low: readonly Stock[]): string => fill(strings.ui.tell.supplier, { list: low.map((s) => [s.name, toGet(s), s.unit].filter(Boolean).join(' ')).join(strings.app.listSeparator) });
/** To the other one at home: a day of homework, what is done said so, and what goes in the bag. */
export function tellHomework(title: string, all: readonly Homework[]): string {
  const T = strings.ui.tell;
  const line = (h: Homework) => { const s = [h.who, h.subject, h.text].filter(Boolean).join(' '); return h.done ? fill(T.done, { what: s }) : s; };
  const bag = all.filter((h) => h.bring).map((h) => line({ ...h, subject: undefined, text: thingOf(h.text) }));
  return [title, ...all.filter((h) => !h.bring).map(line), ...(bag.length ? [fill(T.bag, { list: bag.join(strings.app.listSeparator) })] : [])].join('\n');
}
/** To the family after a visit to the doctor. */
export function tellVisit(v: Visit): string {
  const T = strings.ui.tell;
  return [[v.who, dayName(v.day), v.where, v.why].filter(Boolean).join(' '), v.said, v.next ? fill(T.visitNext, { when: [dayName(v.next.day), v.next.at].filter(Boolean).join(' ') }) : '', v.next?.bring ? fill(T.visitBring, { bring: v.next.bring }) : ''].filter(Boolean).join('\n');
}
