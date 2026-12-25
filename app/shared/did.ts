import type { Desk } from './desk';

/** Everything ticked off (plan-2.1.md K110): the notes still up, the ones cleared since, and what was on the projects' lists; the latest first. Pure. */
export type Did = { text: string; day: string; project?: string };
export function didAll(desk: Desk): Did[] {
  return [
    ...desk.did,
    ...desk.notes.flatMap((n) => (n.done ? [{ text: n.text, day: n.done }] : [])),
    ...Object.entries(desk.lists).flatMap(([project, list]) => list.flatMap((i) => (i.done ? [{ text: i.text, day: i.done, project }] : []))),
  ].map((d, i) => ({ d, i })).sort((a, b) => (a.d.day === b.d.day ? b.i - a.i : a.d.day < b.d.day ? 1 : -1)).map(({ d }) => d);
}
/** The notes among them that were ticked off on a day. */
export const didNotes = (desk: Desk, on: (day: string) => boolean): string[] => [
  ...desk.did.filter((d) => on(d.day)).map((d) => d.text), ...desk.notes.filter((n) => n.done && on(n.done)).map((n) => n.text)];
