import { copyFileSync, cpSync, mkdirSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { putIn } from '../shared/manyout';
import type { CommissionMemo } from '../shared/types';
import { changeWords, linesIn } from './own-words';
import { workFiles } from './work-files';

/** A file name out of what the first cell says; `n` when nothing of it can be one. */
const named = (cell: string, n: number) => cell.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/[. ]+$/, '').trim().slice(0, 60) || String(n);

/** One copy of the work a row, into `to` (plan-2.1.md K286). Pictures and styles a page needs go along once. The work itself is only read. */
export function manyOut(memo: CommissionMemo, main: string, to: string, finds: readonly string[], rows: readonly (readonly string[])[]): number {
  const [first, ...others] = workFiles(memo).map((f) => f.name);
  const page = /^\.html?$/i.test(extname(main));
  const dir = page ? join(to, dirname(first)) : to;
  mkdirSync(dir, { recursive: true });
  if (page) for (const f of others) { mkdirSync(dirname(join(to, f)), { recursive: true }); cpSync(join(memo.folder, f), join(to, f)); }
  return copies(main, dir, finds, rows, page ? others : []);
}
/** A copy a row of any file whose words can be changed, the user's own too (D7). The file itself is only read. */
export function copies(main: string, dir: string, finds: readonly string[], rows: readonly (readonly string[])[], others: readonly string[] = []): number {
  const lines = linesIn(main, Infinity);
  const taken = new Set(others.map((f) => f.toLowerCase()));
  rows.forEach((row, i) => {
    const base = named(row[0] ?? '', i + 1);
    let name = base;
    for (let k = 2; taken.has(`${name}${extname(main)}`.toLowerCase()); k++) name = `${base} (${k})`;
    taken.add(`${name}${extname(main)}`.toLowerCase());
    const file = join(dir, `${name}${extname(main)}`);
    copyFileSync(main, file);
    changeWords(file, lines.flatMap((was, at) => { const now = putIn(was, finds, row); return now === was ? [] : [{ i: at, was, now }]; }), (title) => putIn(title, finds, row));
  });
  return rows.length;
}
