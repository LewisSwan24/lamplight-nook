import { numberIn } from './tablechart';
import { isTotal, titleRows, underTitle } from './tablehead';

/** A table put in order (plan-2.1.md K331): each of these takes the rows, the first of them the headings, and gives new ones. Pure. */
export type Table = readonly (readonly string[])[];
export const TABLE_FIXES = ['trim', 'emptyRows', 'emptyCols', 'sameRows', 'flip', 'sum'] as const;
export const COLUMN_FIXES = ['up', 'down', 'sameHere', 'fill', 'days', 'numbers', 'split', 'join', 'left', 'drop'] as const;
export type TableFix = (typeof TABLE_FIXES)[number];
export type ColumnFix = (typeof COLUMN_FIXES)[number];
const MONTHS_EN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const at = (r: readonly string[], i: number) => r[i] ?? '';
export const wideOf = (t: Table) => Math.max(0, ...t.map((r) => r.length));
const body = (t: Table, f: (rows: (readonly string[])[]) => (readonly string[])[]): Table => [t[0], ...f(t.slice(1))];
const column = (t: Table, c: number, f: (v: string) => string): Table => body(t, (rows) => rows.map((r) => Array.from({ length: Math.max(r.length, c + 1) }, (_, i) => (i === c ? f(at(r, i)) : at(r, i)))));

/** A day as people write it, as 2026-03-08; null for anything else. The month comes first only where the year is last, as in 3/8/2026, and the day when it cannot be a month. */
export function dayIn(v: string, dayFirst = false): string | null {
  // The time after a day, as a spreadsheet writes it, is let go (plan-2.1.md K504).
  const s = v.normalize('NFKC').trim().replace(/[T\s]+\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?\s*(?:[ap]m|z|[+-]\d{2}:?\d{2})?$/i, '');
  const named = /^(\d{1,2})[\s-]([A-Za-z]{3,9})\.?[\s,-]+(\d{4})$/.exec(s) ?? /^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/.exec(s);
  if (named) { const [d, mon] = /^\d/.test(named[1]) ? [named[1], named[2]] : [named[2], named[1]]; const n = MONTHS_EN.indexOf(mon.slice(0, 3).toLowerCase()) + 1; return n ? dayIn(`${named[3]}-${n}-${d}`) : null; }
  const m = /^(\d{4})\s*[-/.\u5E74]\s*(\d{1,2})\s*[-/.\u6708]\s*(\d{1,2})\s*[\u65E5\u53F7]?$/.exec(s) ?? /^(\d{4})(\d{2})(\d{2})$/.exec(s);
  const other = m ? null : /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s.replace(/^(\d{1,2}\/\d{1,2}\/)([23]\d)$/, '$120$2'));
  const [y, a, b] = m ? [m[1], m[2], m[3]] : other ? (Number(other[1]) > 12 || (dayFirst && Number(other[2]) <= 12) ? [other[3], other[2], other[1]] : [other[3], other[1], other[2]]) : [];
  if (!y || !a || !b) return null;
  const day = `${y}-${a.padStart(2, '0')}-${b.padStart(2, '0')}`;
  const d = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(day) ? day : null;
}
/** Whether a column writes the day before the month: one of them says so when its first number cannot be a month, and then they all do. */
export const daysFirst = (t: Table, c: number): boolean => t.slice(1).some((r) => { const m = /^\s*(\d{1,2})[-/.](\d{1,2})[-/.](?:\d{4}|[23]\d)\b/.exec(at(r, c)); return !!m && Number(m[1]) > 12 && Number(m[2]) <= 12; });
export { titleRows } from './tablehead';
/** Headings over numbers that only tell one row from another. */
const NAMED = /^(?:序号|编号|学号|工号|座号|考号|房号|单号|订单号|卡号|账号|身份证号?码?|(?:联系)?电话|手机号?码?|邮编|邮政编码|年份|no\.?|#|id|s\/n|(?:order|student|staff|account|invoice|room|phone|telephone|mobile)(?: (?:no\.?|number|id))?|post ?code|zip(?: code)?|year)$/i;
/** What parts a cell: the first of these that most cells have. */
const PARTS = ['\n', ';', '\uFF1B', '\u3001', '/', '|', ',', '\uFF0C', ' - ', ' '] as const;
export function partedBy(t: Table, c: number): string | null {
  const cells = underTitle(t).slice(1).map((r) => at(r, c).trim()).filter(Boolean);
  // Numbers with their thousands and days have marks in them, and are one thing.
  if (cells.length && cells.every((v) => numberIn(v) !== null || dayIn(v))) return null;
  return PARTS.find((p) => cells.length > 0 && cells.filter((v) => v.includes(p)).length * 2 >= cells.length) ?? null;
}
const kept = (rows: (readonly string[])[], key: (r: readonly string[]) => string) => { const seen = new Set<string>(); return rows.filter((r) => { const k = key(r); if (seen.has(k)) return false; seen.add(k); return true; }); };

/** What is done to the rows leaves the title over them alone. */
const below = (t: Table, f: (rows: Table) => Table): Table => { const n = titleRows(t); return n ? [...t.slice(0, n), ...f(t.slice(n))] : f(t); };
export const fixTable = (t: Table, how: TableFix, words: { sum: string }): Table => below(t, (rows) => fixRows(rows, how, words));
function fixRows(t: Table, how: TableFix, words: { sum: string }): Table {
  if (!t.length) return t;
  switch (how) {
    case 'trim': return t.map((r) => r.map((v) => v.replace(/[\u00A0\u3000\t ]+/g, ' ').trim()));
    case 'emptyRows': return body(t, (rows) => rows.filter((r) => r.some((v) => v.trim())));
    case 'emptyCols': { const keep = Array.from({ length: wideOf(t) }, (_, i) => i).filter((i) => t.slice(1).some((r) => at(r, i).trim())); return t.map((r) => keep.map((i) => at(r, i))); }
    case 'sameRows': return body(t, (rows) => kept(rows, (r) => JSON.stringify(r.map((v) => v.trim()))));
    case 'flip': return Array.from({ length: wideOf(t) }, (_, i) => t.map((r) => at(r, i)));
    case 'sum': {
      if (t.length > 2 && isTotal(t.at(-1))) return t;
      const sums = Array.from({ length: wideOf(t) }, (_, i) => {
        const cells = t.slice(1).map((r) => at(r, i)).filter((v) => v.trim());
        const all = cells.map(numberIn);
        // A phone number or a year is a number too, but nobody wants it added up.
        return cells.length && all.every((n) => n !== null) && !NAMED.test(at(t[0], i).trim()) && !cells.every((v) => /^\d{8,}$|^(?:19|20)\d\d$/.test(v.replace(/\s/g, ''))) ? String(Math.round((all as number[]).reduce((n, x) => n + x, 0) * 1e6) / 1e6) : '';
      });
      if (!sums.some(Boolean)) return t;
      const free = sums.findIndex((v) => !v);
      return [...t, sums.map((v, i) => (i === free ? words.sum : v))];
    }
  }
}
export const fixColumn = (t: Table, c: number, how: ColumnFix): Table => below(t, (rows) => fixCells(rows, c, how));
function fixCells(t: Table, c: number, how: ColumnFix): Table {
  if (!t.length || c >= wideOf(t)) return t;
  switch (how) {
    case 'up': case 'down': {
      const turn = how === 'up' ? 1 : -1;
      const first = daysFirst(t, c);
      // A total stays at the foot.
      const foot = t.length > 3 && isTotal(t.at(-1)) ? t.slice(-1) : [];
      return [...body(foot.length ? t.slice(0, -1) : t, (rows) => rows.map((r, i) => ({ r, i, v: at(r, c).trim(), n: numberIn(at(r, c)), d: dayIn(at(r, c), first) })).sort((a, b) => {
        // What is empty stays at the end either way.
        if (!a.v || !b.v) return a.v ? -1 : b.v ? 1 : a.i - b.i;
        const by = a.d && b.d ? (a.d < b.d ? -1 : a.d > b.d ? 1 : 0) : a.n !== null && b.n !== null ? a.n - b.n : a.v.localeCompare(b.v, 'zh-CN', { numeric: true });
        return by * turn || a.i - b.i;
      }).map((x) => x.r)), ...foot];
    }
    case 'sameHere': return body(t, (rows) => { let blank = 0; return kept(rows, (r) => at(r, c).trim() || `\u0000${blank++}`); });
    case 'fill': { let last = ''; return column(t, c, (v) => { if (v.trim()) last = v; return v.trim() ? v : last; }); }
    case 'days': { const first = daysFirst(t, c); return column(t, c, (v) => dayIn(v, first) ?? v); }
    case 'numbers': return column(t, c, (v) => { const n = numberIn(v); return n === null ? v : /[%\uFF05]/.test(v) ? `${n}%` : String(n); });
    case 'split': {
      const by = partedBy(t, c);
      if (!by) return t;
      const parts = t.map((r, i) => (i ? at(r, c).split(by).map((v) => v.trim()).filter(Boolean) : [at(r, c)]));
      const n = Math.min(12, Math.max(...parts.map((p) => p.length)));
      return t.map((r, i) => [...Array.from({ length: c }, (_, k) => at(r, k)), ...Array.from({ length: n }, (_, k) => (i ? (k === n - 1 ? parts[i].slice(k).join(by) : parts[i][k] ?? '') : `${at(r, c)}${k ? ` ${k + 1}` : ''}`)), ...r.slice(c + 1)]);
    }
    case 'join': return c + 1 >= wideOf(t) ? t : t.map((r) => [...Array.from({ length: c }, (_, k) => at(r, k)), [at(r, c), at(r, c + 1)].map((v) => v.trim()).filter(Boolean).join(' '), ...r.slice(c + 2)]);
    case 'left': return c === 0 ? t : t.map((r) => { const x = Array.from({ length: Math.max(r.length, c + 1) }, (_, k) => at(r, k)); [x[c - 1], x[c]] = [x[c], x[c - 1]]; return x; });
    case 'drop': return t.map((r) => r.filter((_, i) => i !== c));
  }
}
/** How many cells or rows are not as they were, for saying what was done. */
export function changedBy(a: Table, b: Table): { rows: number; cells: number } {
  const same = a.length === b.length && wideOf(a) === wideOf(b);
  return { rows: b.length - a.length, cells: same ? a.reduce((n, r, y) => n + r.reduce((m, v, x) => m + (v === (b[y][x] ?? '') ? 0 : 1), 0), 0) : 0 };
}
export const sheetText = (t: Table): string => `\uFEFF${t.map((r) => r.map((c) => (/[",\r\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\r\n')}\r\n`;
