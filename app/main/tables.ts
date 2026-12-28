import { readFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { decoded } from '../shared/decoded';
import type { WorkTable } from '../shared/types';
import { readDocument } from './office/read';
import { fragmentWords } from './own-words';

/** The tables in a work (plan-2.1.md K259), to be copied or saved as CSV: what the shop can read itself, without asking anyone. */
const TABLES_MOST = 40;
const ROWS_MOST = 5000;

/** What stands between the cells of such a file (plan-2.1.md K488): Excel writes semicolons where the comma is for decimals, and tabs as "Unicode text". */
export function parting(text: string): string {
  const said = /^\uFEFF?sep=(.)\r?\n/i.exec(text)?.[1];
  if (said) return said;
  const lines = text.slice(0, 20_000).replace(/"[^"]*"/g, '').split(/\r?\n/).filter((l) => l.trim()).slice(0, 20);
  const alike = (c: string) => { const n = (lines[0] ?? '').split(c).length; return n > 1 ? lines.filter((l) => l.split(c).length === n).length : 0; };
  return [',', '\t', ';'].reduce((best, c) => (alike(c) > alike(best) ? c : best));
}
/** CSV read into cells: quoted ones may hold commas, quotes doubled and new lines. */
export function csvRows(text: string, all = false, by = ','): string[][] {
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  const end = () => { rows.at(-1)!.push(cell); cell = ''; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"' && !cell) quoted = true;
    else if (c === by) end();
    else if (c === '\n') { end(); rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  end();
  return all ? rows : rows.filter((r) => r.some((x) => x.trim()));
}

/** A cell across several columns or rows keeps the ones after it under their own headings: where it goes on, the cells are empty. */
function gridOf(rows: readonly (readonly { text: string; wide: number; high: number }[])[]): string[][] {
  const taken: number[] = [];
  return rows.map((r) => {
    const out: string[] = [];
    const pass = () => { while (taken[out.length] > 0) { taken[out.length]--; out.push(''); } };
    for (const c of r) {
      pass();
      for (let i = 0; i < c.wide; i++) { taken[out.length] = c.high - 1; out.push(i ? '' : c.text); }
    }
    pass();
    return out;
  });
}
function pageTables(html: string): WorkTable[] {
  const bare = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|template)\b[\s\S]*?<\/\1\s*>/gi, '');
  return [...bare.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table\s*>/gi)].map((m) => ({
    name: fragmentWords(/<caption\b[^>]*>([\s\S]*?)<\/caption/i.exec(m[1])?.[1] ?? '') || fragmentWords([...bare.slice(0, m.index).matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]/gi)].at(-1)?.[1] ?? ''),
    rows: gridOf([...m[1].matchAll(/<tr\b[^>]*>([\s\S]*?)(?=<\/tr|<tr\b|$)/gi)].map((r) => [...r[1].matchAll(/<t[hd]\b([^>]*)>([\s\S]*?)(?=<\/t[hd]|<t[hd]\b|$)/gi)].map((c) => {
      const over = (name: string, most: number) => Math.max(1, Math.min(most, Number(new RegExp(`${name}\\s*=\\s*["']?(\\d+)`, 'i').exec(c[1])?.[1] ?? 1) || 1));
      return { text: fragmentWords(c[2]), wide: over('colspan', 50), high: over('rowspan', 1000) };
    }))),
  }));
}

/** Tables written with bars, as in Markdown and in what is read out of Word; the heading above names them. */
function barTables(lines: readonly string[]): WorkTable[] {
  const found: WorkTable[] = [];
  let name = '';
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    if (/^#{1,6} /.test(l)) name = l.replace(/^#+ /, '');
    if (!l.startsWith('|') || !/^\|[\s:|-]+\|?$/.test(lines[i + 1]?.trim() ?? '')) continue;
    const cells = (x: string) => x.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replaceAll('\\|', '|'));
    const rows = [cells(l)];
    for (i += 2; lines[i]?.trim().startsWith('|'); i++) rows.push(cells(lines[i]));
    found.push({ name, rows });
  }
  return found;
}

export function tablesIn(file: string): WorkTable[] {
  const ext = extname(file).toLowerCase();
  const own = basename(file, extname(file));
  const all = ((): WorkTable[] => {
    const bytes = ext === '.xls' || ext === '.xlsx' ? readFileSync(file) : null;
    // What a bank or a school calls .xls may be today's Excel, a page or plain text.
    if (ext === '.xlsx' || bytes?.subarray(0, 2).toString() === 'PK') return readDocument(file, { as: '.xlsx' }).split(/^## /m).slice(1).map((s) => {
      const cut = s.indexOf('\n');
      const text = cut < 0 ? '' : s.slice(cut + 1);
      // The notes under a sheet (drop-down lists, charts, how much was left out) are for the staff.
      return { name: cut < 0 ? s : s.slice(0, cut), rows: csvRows(text).filter((r) => !/^\((Showing the first|Drop-down list|Chart)/.test(r[0])) };
    });
    if (ext === '.docx') return barTables(readDocument(file).split('\n'));
    const text = ['.csv', '.tsv', '.txt', '.xls', '.md', '.html', '.htm'].includes(ext) ? decoded(bytes ?? readFileSync(file)) : '';
    const plain = ['.csv', '.tsv', '.txt'].includes(ext) || (ext === '.xls' && !/<table\b/i.test(text));
    return plain ? [{ name: own, rows: csvRows(text, false, parting(text)) }] : ext === '.md' ? barTables(text.split(/\r?\n/)) : pageTables(text);
  })();
  return all.map((t) => ({ name: t.name || own, rows: t.rows.filter((r) => r.some(Boolean)).slice(0, ROWS_MOST) })).filter((t) => t.rows.length > 1).slice(0, TABLES_MOST);
}

/** As a file Excel opens with its Chinese whole. */
export const csvOf = (rows: readonly (readonly string[])[], by = ','): string => `\uFEFF${rows.map((r) => r.map((c) => (/["\r\n]/.test(c) || c.includes(by) ? `"${c.replaceAll('"', '""')}"` : c)).join(by)).join('\r\n')}\r\n`;
