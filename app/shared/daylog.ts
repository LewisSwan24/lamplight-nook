import { choresInOrder, dueIn, type Chore } from './chores';
import type { Desk } from './desk';
import { withPart } from './gaugeparts';
import { markAt, type Gauge } from './gauges';
import { habitsOn, type Habit } from './habits';

/** What is noted day by day, all of it on one sheet (plan-2.1.md K396). Pure. */
const back = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
/** Used within the last two weeks: something given up is not asked after. */
const lately = (day: string | undefined, today: string) => !!day && day >= back(today, 14);
export type DayLog = { habits: Habit[]; chores: Chore[]; gauges: Gauge[]; water: boolean; mood: boolean };
/** What stands on the sheet of `day`: chores that are due or were done that day, and the rest as it is. */
export const dayLog = (desk: Desk, day: string): DayLog => ({
  habits: habitsOn(desk.habits, day), chores: choresInOrder(desk.chores, day).filter((c) => dueIn(c, day) <= 0 || c.done.includes(day)), gauges: desk.gauges,
  water: Object.entries(desk.water.days).some(([d, n]) => n > 0 && lately(d, day)), mood: Object.keys(desk.moods).some((d) => lately(d, day)),
});
/** What is still to note today, by name. */
export function leftToNote(desk: Desk, today: string, words: { water: string; mood: string }): string[] {
  const l = dayLog(desk, today);
  return [
    ...l.habits.filter((h) => !h.done.includes(today)).map((h) => h.name), ...l.chores.filter((c) => !c.done.includes(today)).map((c) => c.name),
    // Nothing yet today, or the evening's still to come for somebody who writes that down (D44).
    ...l.gauges.filter((g) => lately(g.list.at(-1)?.day, today)).flatMap((g) => (!g.list.some((m) => m.day === today) ? [g.name] : !markAt(g, today, 'pm') && lately(g.list.filter((m) => m.part === 'pm').at(-1)?.day, today) ? [withPart(g.name, 'pm')] : [])),
    ...(l.water && (desk.water.days[today] ?? 0) < desk.water.goal ? [words.water] : []), ...(l.mood && !desk.moods[today] ? [words.mood] : []),
  ];
}
export const dayBefore = (day: string) => back(day, 1);
