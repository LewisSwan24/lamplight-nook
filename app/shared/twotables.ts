import { numberIn } from './tablechart';
import { dayIn } from './tablefix';
import { isTotal, underTitle } from './tablehead';

/** Two versions of a table held side by side (plan-2.1.md K299): who came, who went, and which cell is another. Pure. */
type Rows = readonly (readonly string[])[];
export type TablesDiffer = {
  gone: string[][]; came: string[][]; changed: { key: string; cells: { head: string; was: string; now: string }[] }[]; same: number;
  /** Columns that only one of them has. */ headsGone: string[]; headsCame: string[];
};

const cell = (r: readonly string[], i: number) => (r[i] ?? '').trim();
const alike = (a: string, b: string) => { if (a === b) return true; const [d, e] = [dayIn(a), dayIn(b)]; if (d && e) return d === e; const [x, y] = [numberIn(a), numberIn(b)]; return x !== null && x === y && /[%\uFF05]/.test(a) === /[%\uFF05]/.test(b); };
export const headsOf = (rows: Rows) => (underTitle(rows)[0] ?? []).map((h) => h.trim());
/** The columns both have, by their headings. */
export const shared = (a: Rows, b: Rows) => { const other = new Set(headsOf(b)); return [...new Set(headsOf(a))].filter((h) => h && other.has(h)); };
/** The one that tells the rows apart best: the most different things in it, and the first of those. */
export function bestKey(a: Rows, b: Rows): string | null {
  const score = (h: string) => Math.min(...[a, b].map((t) => { const i = headsOf(t).indexOf(h); const all = underTitle(t).slice(1).filter((r) => !isTotal(r)).map((r) => cell(r, i)); return new Set(all.filter(Boolean)).size / Math.max(1, all.length); }));
  return shared(a, b).map((h) => ({ h, s: score(h) })).reduce<{ h: string; s: number } | null>((best, x) => (!best || x.s > best.s ? x : best), null)?.h ?? null;
}

export function compareTables(a: Rows, b: Rows, key: string): TablesDiffer {
  const [ha, hb] = [headsOf(a), headsOf(b)];
  const both = shared(a, b).filter((h) => h !== key);
  /** The second row of one name is its second, and is held against the other's second. */
  const byKey = (rows: Rows, at: number) => {
    const seen = new Map<string, number>();
    return new Map(underTitle(rows).slice(1).map((r) => { const k = cell(r, at); const n = (seen.get(k) ?? 0) + 1; seen.set(k, n); return [n > 1 ? `${k} (${n})` : k, r] as const; }));
  };
  const [ra, rb] = [byKey(a, ha.indexOf(key)), byKey(b, hb.indexOf(key))];
  const changed = [...ra].flatMap(([k, r]) => {
    const now = rb.get(k);
    const cells = now ? both.map((h) => ({ head: h, was: cell(r, ha.indexOf(h)), now: cell(now, hb.indexOf(h)) })).filter((c) => !alike(c.was, c.now)) : [];
    return cells.length ? [{ key: k, cells }] : [];
  });
  const [gone, came] = [[...ra].filter(([k]) => !rb.has(k)).map(([, r]) => [...r]), [...rb].filter(([k]) => !ra.has(k)).map(([, r]) => [...r])];
  return { gone, came, changed, same: ra.size - gone.length - changed.length, headsGone: ha.filter((h) => h && !hb.includes(h)), headsCame: hb.filter((h) => h && !ha.includes(h)) };
}

/** What differs as a sheet of its own. */
export function differSheet(d: TablesDiffer, words: { how: string; key: string; column: string; was: string; now: string; gone: string; came: string; changed: string }, keyAt: { a: number; b: number }): string {
  const rows = [[words.how, words.key, words.column, words.was, words.now],
    ...d.gone.map((r) => [words.gone, cell(r, keyAt.a), '', '', '']), ...d.came.map((r) => [words.came, cell(r, keyAt.b), '', '', '']),
    ...d.changed.flatMap((c) => c.cells.map((x) => [words.changed, c.key, x.head, x.was, x.now]))];
  return `\uFEFF${rows.map((r) => r.map((c) => (/[",\r\n]/.test(c) ? `"${c.replaceAll('"', '""')}"` : c)).join(',')).join('\r\n')}\r\n`;
}
