/**
 * One work saved as many (plan-2.1.md K286): a certificate, an invitation or a place card where only a few words differ. Pure: how a
 * list pasted from anywhere is read, and how the words are put in.
 */
export const MANY_MOST = 200;
export const MANY_WORDS = 5;

/** A row a line, its cells by tabs (a spreadsheet copied) or, with more than one word to change, by commas. */
export const manyRows = (list: string, cells: number): string[][] =>
  list.split(/\r?\n/).map((l) => (l.includes('\t') ? l.split('\t') : cells > 1 ? l.split(/[,\uFF0C]/) : [l]).map((c) => c.trim())).filter((r) => r.some(Boolean)).slice(0, MANY_MOST);

/** All of them at once, the longest first: what one puts in is never taken for another. */
export function putIn(line: string, finds: readonly string[], row: readonly string[]): string {
  const order = finds.map((f, i) => ({ f, to: row[i] ?? '' })).sort((a, b) => b.f.length - a.f.length);
  const any = new RegExp(order.map((o) => o.f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  return line.replace(any, (hit) => order.find((o) => o.f === hit)!.to);
}
