import type { Desk } from './desk';
import { bagFor, thingOf, type Homework } from './homework';
import { ofDay } from './pills';

const next = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** What the books have for one day, to print with the rest of it (D31): the medicines by the hour with those ticked said so, the homework for the next day and what is
 * late, and what goes in the bag tonight. */
export function dayBooks(desk: Desk, today: string): { pills: { at: string; name: string; done: boolean }[]; homework: string[]; bag: string[] } {
  const due = next(today);
  const words = (h: Omit<Homework, 'id'>) => [h.who, h.bring ? thingOf(h.text) : [h.subject, h.text].filter(Boolean).join(' ')].filter(Boolean).join(' ');
  const open = desk.homework.filter((h) => !h.done);
  return {
    pills: ofDay(desk.pills, today).map((x) => ({ at: x.at, name: [x.pill.who, x.pill.name, x.pill.dose].filter(Boolean).join(' '), done: !!x.when })).sort((a, b) => a.at.localeCompare(b.at)),
    homework: open.filter((h) => !h.bring && h.due <= due).map(words),
    bag: [...open.filter((h) => h.bring && h.due === due), ...bagFor(desk.schoolBag, desk.homework, due)].map(words),
  };
}
