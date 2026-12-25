import { birthdayIn } from './people';
import { counted } from './counts';
import { OUT_KINDS, type PurseKind } from './purse';
import type { Desk } from './desk';
import type { ActorId, CommissionMemo } from './types';

/**
 * What the staff would suggest making (plan-2.1.md K213), from what is written down in the shop: a birthday that is near, a day
 * being counted down to, a résumé grown old, a month of accounts, a book just finished, a box of recipes. Worked out on this
 * computer; nothing is sent anywhere and nothing is made until the user hands in the slip. Pure.
 */
export type HunchKind = 'born' | 'count' | 'resume' | 'purse' | 'book' | 'recipes';
export type Hunch = {
  /** What it is about, so that one turned down stays away. */ id: string;
  kind: HunchKind; who: ActorId; vars: Record<string, string>;
  /** Goes with the slip, below what is wanted: the user's own lines. */ details?: string;
  /** An older work to be changed, in place of a new one. */ work?: { id: string; title: string };
};
export type Hunches = { off?: boolean; gone: string[] };
const GONE = 200;
export const readHunches = (v: unknown): Hunches => {
  const h = (v && typeof v === 'object' ? v : {}) as Partial<Hunches>;
  return { ...(h.off === true ? { off: true } : {}), gone: [...new Set((Array.isArray(h.gone) ? h.gone : []).filter((g): g is string => typeof g === 'string' && g.length < 80))].slice(-GONE) };
};

const DAY_MS = 86_400_000;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
const DETAILS = 1500;
const cut = (s: string) => [...s].slice(0, DETAILS).join('');

export function hunchesFor(desk: Desk, works: readonly CommissionMemo[], today: string, kindName: (k: PurseKind) => string): Hunch[] {
  if (desk.hunches.off) return [];
  const out: Hunch[] = [];
  for (const p of desk.people) {
    const n = birthdayIn(p, today);
    if (n !== null && n >= 1 && n <= 10) out.push({ id: `born:${p.id}:${today.slice(0, 4)}`, kind: 'born', who: 'qingdai', vars: { name: p.name, n: String(n) }, ...(p.note ? { details: p.note } : {}) });
  }
  for (const c of counted(desk.counts, today)) if (c.left >= 5 && c.left <= 30) out.push({ id: `count:${c.id}:${c.next}`, kind: 'count', who: 'adeng', vars: { name: c.name, n: String(c.left), day: c.next } });
  const old = [...works].reverse().find((w) => w.result === 'done' && w.form?.template === 'resume' && !w.away);
  const months = old ? Math.floor(daysBetween(old.date, today) / 30) : 0;
  if (old && months >= 3) out.push({ id: `resume:${old.id}:${Math.floor(months / 3)}`, kind: 'resume', who: 'aqian', vars: { title: old.title, n: String(months) }, work: { id: old.id, title: old.title } });
  // Last month's accounts in the first week of the next, once there is enough in them to draw.
  const month = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
  month.setUTCMonth(month.getUTCMonth() - 1);
  const last = month.toISOString().slice(0, 7);
  const spent = desk.purse.filter((l) => l.day.startsWith(last) && (OUT_KINDS as readonly string[]).includes(l.kind));
  if (Number(today.slice(8)) <= 7 && spent.length >= 10) {
    const sums = OUT_KINDS.map((k) => ({ k, sum: spent.filter((l) => l.kind === k).reduce((n, l) => n + l.sum, 0) })).filter((s) => s.sum).sort((a, b) => b.sum - a.sum);
    out.push({ id: `purse:${last}`, kind: 'purse', who: 'xiaoju', vars: { month: String(Number(last.slice(5))), n: String(spent.length) }, details: cut(sums.map((s) => `${kindName(s.k)} ${(s.sum / 100).toFixed(2)}`).join('\n')) });
  }
  const book = [...desk.reading].filter((b) => b.done && daysBetween(b.done, today) >= 0 && daysBetween(b.done, today) <= 10).sort((a, b) => b.done!.localeCompare(a.done!))[0];
  if (book) out.push({ id: `book:${book.id}`, kind: 'book', who: 'xiaozhe', vars: { title: book.title }, ...(book.words ? { details: cut(book.words) } : {}) });
  if (desk.recipes.length >= 6) out.push({ id: `recipes:${Math.floor(desk.recipes.length / 6)}`, kind: 'recipes', who: 'xiaodou', vars: { n: String(desk.recipes.length) }, details: cut(desk.recipes.map((r) => `${r.name}: ${r.need.join(', ')}`).join('\n')) });
  return out.filter((h) => !desk.hunches.gone.includes(h.id));
}

/** One a day: the same one all day, another the next while there are others. */
export const hunchOf = (all: readonly Hunch[], today: string): Hunch | null => (all.length ? all[Math.floor(Date.parse(`${today}T00:00:00Z`) / DAY_MS) % all.length] : null);
