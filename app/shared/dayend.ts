import { didAll } from './did';
import { habitsOn } from './habits';
import { BLOCK_CHARS, type Block } from './dayplan';
import { OUT_KINDS } from './purse';
import { fixedOn } from './weekly';
import type { Desk } from './desk';
import type { CommissionMemo } from './types';

/** What a day came to (plan-2.1.md K216), from what is written down in the shop. Pure. */
export type DayEnd = { works: string[]; changed: string[]; did: string[]; left: string[]; focus: number; habits: { done: string[]; all: number }; spent: number };
/** What the plan of the day still held (plan-2.1.md K438): not what comes every week anyway, nor what is on the board as a note. */
export function planLeft(desk: Desk, day: string): Block[] {
  const fixed = fixedOn(desk.weekly.list, day);
  const notes = new Set(desk.notes.filter((n) => !n.done && n.due && n.due <= day).map((n) => [...n.text].slice(0, BLOCK_CHARS).join('')));
  return (desk.plan[day] ?? []).filter((b) => !b.done && !notes.has(b.text) && !fixed.some((f) => f.at === b.at && f.text === b.text));
}
export function dayEnd(desk: Desk, commissions: readonly CommissionMemo[], day: string): DayEnd {
  const habits = habitsOn(desk.habits, day);
  return {
    works: commissions.filter((c) => c.result === 'done' && c.date === day).map((c) => c.title),
    changed: commissions.filter((c) => c.date !== day && c.asks?.some((a) => a.date === day)).map((c) => c.title),
    did: didAll(desk).filter((d) => d.day === day).map((d) => d.text),
    left: [...desk.notes.filter((n) => !n.done && n.due && n.due <= day).map((n) => n.text), ...planLeft(desk, day).map((b) => b.text)],
    focus: desk.focus.filter((f) => f.day === day).reduce((n, f) => n + f.minutes, 0),
    habits: { done: habits.filter((h) => h.done.includes(day)).map((h) => h.name), all: habits.length },
    spent: desk.purse.filter((l) => l.day === day && (OUT_KINDS as readonly string[]).includes(l.kind)).reduce((n, l) => n + l.sum, 0),
  };
}
export const nextDay = (day: string): string => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
