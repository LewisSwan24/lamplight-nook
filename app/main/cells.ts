import { readFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { decoded } from '../shared/decoded';
import { numberIn } from '../shared/tablechart';
import type { CellChange, WorkSheet } from '../shared/types';
import { cellsFixed, editXlsx, type XlsxEdit } from './office/edit';
import { computeBook, formulaProblem } from './office/formula';
import { bookCells, readDocument } from './office/read';
import { letters } from './office/xlsx';
import { csvOf, csvRows, parting } from './tables';
import { overwrite } from './own-write';

/** The cells of a table that is a work, changed by hand (plan-2.1.md K323): CSV and Excel, each cell with its place. */
const ROWS_MOST = 2000;
const kind = (file: string) => extname(file).toLowerCase();
const textOf = (file: string) => decoded(readFileSync(file)).replace(/^\uFEFF/, '');
const ownCsv = (file: string) => { const text = textOf(file); const rows = csvRows(text, true, parting(text)); return rows.at(-1)?.join('') === '' ? rows.slice(0, -1) : rows; };

export function sheetsOf(file: string): WorkSheet[] {
  if (kind(file) === '.csv') return [{ name: basename(file, extname(file)), rows: ownCsv(file).slice(0, ROWS_MOST).map((r, i) => ({ n: i + 1, cells: r.map((t) => ({ t })) })) }];
  if (kind(file) !== '.xlsx') return [];
  const buf = readFileSync(file);
  const book = bookCells(buf);
  const worth = computeBook(book);
  const fixed = cellsFixed(buf);
  // Read as numbered, a date is the day it is and every row says which one it is.
  return readDocument(file, { numbered: true }).split(/^## /m).slice(1).map((text, i) => {
    const cut = text.indexOf('\n');
    const sheet = book[i];
    const rows = csvRows(cut < 0 ? '' : text.slice(cut + 1)).filter((r) => /^\d+$/.test(r[0]));
    return { name: sheet?.name ?? '', ...(fixed ? { fixed: true as const } : {}), rows: rows.map(([n, ...cells]) => ({ n: Number(n), cells: cells.map((t, c) => {
      const at = `${letters(c)}${n}`;
      const own = sheet?.cells[at];
      if (!own || typeof own !== 'object') return { t };
      const v = worth[sheet.name]?.[at];
      return { t: own.f, v: v === undefined ? '' : typeof v === 'object' ? v.error : typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : String(v) };
    }) })) };
  });
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** A day written any plain way, "2026/12/30", "12月30日", "30 Dec", as 2026-12-30; the year is that of the day it stands in for. */
function dayTyped(typed: string, was: string): string | null {
  const s = typed.normalize('NFKC').trim();
  const en = /^(?:(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})|([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?)(?:,?\s+(\d{4}))?$/i.exec(s);
  const m = en ? [, en[5], String(MONTHS.indexOf((en[2] ?? en[3]).slice(0, 3).toLowerCase()) + 1), en[1] ?? en[4]] : /^(?:(\d{4})\s*[-/.年]\s*)(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*[日号]?$/.exec(s) ?? /^()(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?$/.exec(s);
  if (!m) return null;
  const day = `${m[1] || was.slice(0, 4)}-${m[2]!.padStart(2, '0')}-${m[3]!.padStart(2, '0')}`;
  const at = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === day ? day : null;
}
/** What is typed, as a cell holds it: a formula, a number, a day where a day was, or words. What was kept as words stays words. */
function valueOf(now: string, was: string, before: unknown): XlsxEdit['value'] {
  if (now.startsWith('=') && now.length > 1) return { f: now };
  const day = typeof before === 'number' && DAY.test(was) ? dayTyped(now, was) : null;
  if (day) return Math.round(Date.parse(day) / 86_400_000) + 25_569;
  if (/^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(now) && !(typeof before === 'string' && /^-?[\d.]+$/.test(before))) return Number(now);
  // Over a number, or where nothing stood, "1,280" and "￥1280" are sums: kept as words, no total would count them.
  const nothing = before === undefined || before === null || before === '';
  const n = typeof before === 'number' || (nothing && /^[^%]*\d$|元$/.test(now.trim())) ? numberIn(now.replace(/(\d)\s*k\s*$/i, '$1')) : null;
  return n === null ? now : /%\s*$/.test(now) ? n / 100 : /\dk\s*$/i.test(now) ? n * 1000 : n;
}

/** True when a formula among them may not go in: one that reaches out of the workbook. */
export const badFormula = (changes: readonly CellChange[]): boolean => changes.some((c) => c.now.startsWith('=') && c.now.length > 1 && formulaProblem(c.now) !== undefined);

/** False when the file is no longer as it was shown. */
export function changeCells(file: string, changes: readonly CellChange[]): boolean {
  const sheets = sheetsOf(file);
  if (changes.some((c) => (sheets[c.s]?.rows.find((r) => r.n === c.row)?.cells[c.col]?.t ?? '') !== c.was)) return false;
  if (kind(file) === '.csv') {
    const rows = ownCsv(file);
    for (const c of changes) {
      while (rows.length < c.row) rows.push([]);
      const row = rows[c.row - 1];
      while (row.length <= c.col) row.push('');
      row[c.col] = c.now;
    }
    const wide = Math.max(...rows.map((r) => r.length));
    overwrite(file, csvOf(rows.map((r) => [...r, ...Array<string>(wide - r.length).fill('')]), parting(textOf(file))));
    return true;
  }
  const buf = readFileSync(file);
  const book = bookCells(buf);
  overwrite(file, editXlsx(buf, changes.map((c) => { const cell = `${letters(c.col)}${c.row}`; return { sheet: sheets[c.s].name, cell, value: valueOf(c.now, c.was, book[c.s]?.cells[cell]) }; })));
  return true;
}
