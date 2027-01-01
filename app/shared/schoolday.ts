import type { Desk, DeskChange } from './desk';
import { daysTo } from './dues';
import { bagFor, byDue, thingOf, type BagItem, type Homework } from './homework';
import { dateFormat, fill, strings } from './i18n';

const H = strings.ui.homework;
export const dayName = (day: string) => dateFormat({ weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
export const forDay = (day: string, today: string) => { const n = daysTo(day, today); return n < 0 ? fill(H.missed, { day: dayName(day) }) : n === 0 ? H.forToday : n === 1 ? H.forTomorrow : fill(H.forDay, { day: dayName(day) }); };
export const bagOn = (due: string, today: string) => fill(H.bagDay, { day: daysTo(due, today) === 1 ? H.tomorrow : dayName(due) });
const tomorrowOf = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** What goes in the bag every week, for tomorrow, as long as it is not on the list itself: ticked, it is put there. */
export const withBag = (all: readonly Homework[], bag: readonly BagItem[], today: string): Homework[] => bagFor(bag, all, tomorrowOf(today)).map((h) => ({ id: '', ...h }));

/** The homework and the bag as a phone has them (D33), each with the name to tick it by; what is taken every week goes by its own. */
export function schoolFor(desk: Desk, today: string): { title: string; list: { id: string; name: string; done: boolean }[] }[] {
  const weekly = (h: Homework) => desk.schoolBag.find((b) => b.text === h.text && b.who === h.who)?.id ?? '';
  const row = (h: Homework) => ({ id: h.id || weekly(h), name: [h.who, h.bring ? '' : h.subject, h.bring ? thingOf(h.text) : h.text].filter(Boolean).join(' '), done: !!h.done });
  return byDue([...desk.homework, ...withBag(desk.homework, desk.schoolBag, today)], today)
    .flatMap(({ due, work, bring }) => [{ title: forDay(due, today), list: work.map(row) }, { title: bagOn(due, today), list: bring.map(row) }]).filter((g) => g.list.length);
}
/** What a tick on the phone does here; null when it is so already or is not there any more. */
export function schoolTick(desk: Desk, id: string, done: boolean, today: string): DeskChange | null {
  const had = desk.homework.find((h) => h.id === id);
  if (had) return { do: 'tickHomework', id, done };
  const item = desk.schoolBag.find((b) => b.id === id);
  const one = item && withBag(desk.homework, [item], today)[0];
  if (!one || !done) return null;
  const { id: _, ...rest } = one;
  return { do: 'addHomework', items: [rest], done: true };
}
