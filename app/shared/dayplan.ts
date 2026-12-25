import { momentOf, timeOk } from './when';

/** What is done from when to when on a day (plan-2.1.md K143), under `desk.plan` by its date. Pure. */
export type Block = { at: string; to: string; text: string; done?: true; /** Told of when it begins. */ ring?: true };
export type Plans = Record<string, Block[]>;
export const BLOCK_CHARS = 60;
export const BLOCKS_MAX = 24;
const DAYS_KEPT = 1000;
const inOrder = (list: Block[]) => list.sort((a, b) => a.at.localeCompare(b.at) || a.to.localeCompare(b.to));

export function readBlocks(v: unknown): Block[] {
  return inOrder((Array.isArray(v) ? v : []).flatMap((b): Block[] => {
    const text = typeof b?.text === 'string' ? [...b.text.trim()].slice(0, BLOCK_CHARS).join('') : '';
    return text && timeOk(b.at) && timeOk(b.to) && b.at < b.to ? [{ at: b.at, to: b.to, text, ...(b.done === true ? { done: true as const } : {}), ...(b.ring === true ? { ring: true as const } : {}) }] : [];
  })).slice(0, BLOCKS_MAX);
}
export const readPlans = (v: unknown): Plans => Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).flatMap(([day, list]): [string, Block[]][] => {
  const blocks = /^\d{4}-\d{2}-\d{2}$/.test(day) ? readBlocks(list) : [];
  return blocks.length ? [[day, blocks]] : [];
}).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-DAYS_KEPT));

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const clockOf = (m: number) => { const n = Math.max(0, Math.min(m, 23 * 60 + 59)); return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`; };
export const later = (t: string, by: number) => clockOf(minutes(t) + by);
/** What has no hour yet, put into the gaps of the day one after the other (plan-2.1.md K420): from `from` on, so many minutes each, and not past `end`. What did not fit is left out. */
export function fitIn(plan: readonly Block[], texts: readonly string[], from: string, long: number, end = '22:00'): Block[] {
  const all = [...plan];
  let at = from;
  for (const text of texts) {
    if (all.length >= BLOCKS_MAX) break;
    // Past every block it would run into, to the end of that one.
    for (let hit: Block | undefined; (hit = all.find((b) => b.at < later(at, long) && at < b.to)); ) at = hit.to;
    if (minutes(at) + long > minutes(end)) break;
    all.push({ at, to: later(at, long), text });
    at = later(at, long);
  }
  return all.sort((a, b) => a.at.localeCompare(b.at));
}
export const longOf = (b: Block) => minutes(b.to) - minutes(b.at);
/** What is on at `time`, and what comes next that is not done. */
export const nowOn = (list: readonly Block[], time: string): { now?: Block; next?: Block } => ({ now: list.find((b) => !b.done && b.at <= time && time < b.to), next: list.find((b) => !b.done && b.at > time) });
/** Those that share some time with one before them. */
export const clashing = (list: readonly Block[]): Set<Block> => new Set(list.filter((b, i) => list.slice(0, i).some((a) => a.to > b.at)));
export const plansRinging = (all: Plans, from: number, to: number, today: string): Block[] => (all[today] ?? []).filter((b) => { const t = b.ring && !b.done ? momentOf(today, b.at) : NaN; return t > from && t <= to; });
