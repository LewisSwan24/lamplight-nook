import type { Desk } from './desk';
import { choresInOrder, dueIn } from './chores';
import { dueSoon, daysTo } from './dues';
import { onDay } from './onday';

/**
 * One word in the morning about the day (plan-2.1.md K414): whose birthday it is, what is to pay, what is due and begins when. Null on a day
 * that holds nothing, so that nothing is said for the sake of it. Pure.
 */
export type MorningWords = { on: Record<string, string>; soon: string; notes: string; chores: string; join: string; comma: string };
export function morningWord(desk: Desk, day: string, titles: ReadonlyMap<string, string>, W: MorningWords): string | null {
  const put = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));
  const dated = onDay(desk, day, day, titles);
  const parts = [
    ...dated.filter((x) => x.kind !== 'plan' && x.kind !== 'chore' && x.kind !== 'letter').map((x) => put(W.on[x.kind], { name: x.text })),
    ...dated.filter((x) => x.kind === 'plan').slice(0, 3).map((x) => `${x.time?.slice(0, 5) ?? ''} ${x.text}`.trim()),
    ...dueSoon(desk.bills, day).filter((d) => daysTo(d.day, day) > 0).slice(0, 2).map((d) => put(W.soon, { name: d.text, n: daysTo(d.day, day) })),
  ];
  const notes = desk.notes.filter((n) => !n.done && n.due && n.due <= day);
  const chores = choresInOrder(desk.chores, day).filter((c) => dueIn(c, day) <= 0);
  if (notes.length) parts.push(put(W.notes, { n: notes.length, first: [...notes[0].text].slice(0, 20).join('') }));
  if (chores.length) parts.push(put(W.chores, { list: chores.slice(0, 3).map((c) => c.name).join(W.comma) }));
  return parts.length ? parts.join(W.join) : null;
}
