import { fill, strings } from './i18n';
import type { Work } from './types';

/** One cell of a table for a spreadsheet: quoted when it has to be, and never taken for a formula. */
export const cell = (v: string | number) => {
  const s = String(v).replace(/\r?\n/g, ' ');
  const safe = typeof v === 'string' && /^[=+\-@\t]/.test(s) ? `'${s}` : s;
  return /[",]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

/** Every work in a table (plan-2.1.md K95), the latest first, for Excel or any spreadsheet; the mark at the front tells Excel it is UTF-8. */
export function workList(works: readonly Work[]): string {
  const L = strings.ui.workList;
  const S = strings.ui.shelf;
  const rows = works.map((w) => [w.title, w.date, S.kinds[w.icon], S.shops[w.shop], w.rounds, w.star ? L.yes : '', w.tags.join(L.join), w.note ?? '', w.want ?? '', w.away ? L.yes : '']);
  return `\ufeff${[L.head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}
export const workListName = (n: number) => fill(strings.ui.workList.file, { n: String(n) });
