import { isTotal, underTitle } from './tablehead';
/** A table drawn as a chart (plan-2.1.md K293). Pure: which columns hold numbers, and the drawing as SVG. */
export type ChartKind = 'bars' | 'line';
/** A number as people write it: 1,234.5, \u00A5320, 45%, (12) for one below nought; null for anything else. */
export function numberIn(cell: string): number | null {
  const s = cell.normalize('NFKC').replace(/[\u2212\u2013]/g, '-')
    // 12,50 and 1.234,50 have their cents after the comma, as much of Europe writes them.
    .replace(/^([^,]*\d),(\d{1,2})(?!\d)/, (_, whole: string, cents: string) => `${whole.replace(/\./g, '')}.${cents}`).replace(/[\s,'$\u00A5\u20AC\u00A3%\u5143]|\b(?:CNY|RMB|USD|EUR|GBP|HKD)\b/gi, '').replace(/^\((.+)\)$/, '-$1');
  // 1.2\u4E07 and 3\u4EBF, as sums are written in Chinese (plan-2.1.md K469).
  const m = /^([-+]?\d*\.?\d+)([\u4E07\u4EBF]?)$/.exec(s);
  // A card's or an account's number, and a code that begins with a nought, are names made of digits: as a number they would lose some (plan-2.1.md K474).
  if (!m || /^[-+]?0\d/.test(m[1]) || m[1].replace(/\D/g, '').length > 15) return null;
  return m[2] ? Math.round(Number(m[1]) * (m[2] === '\u4E07' ? 1e4 : 1e8) * 100) / 100 : Number(m[1]);
}
/** A sum with its unit, "5 kg", "30分钟", "$1.2k" (plan-2.1.md K522); a month, a day or a class is a name. */
const amountIn = (cell: string): number | null => {
  const n = numberIn(cell);
  if (n !== null) return n;
  const m = /^[^\d\-+]{0,3}([-+]?[\d,]*\.?\d+)\s*(k(?![mgb])|万|千)?\s*(?:元|块|个|人|次|分|分钟|小时|秒|天|公斤|斤|克|公里|米|厘米|件|票|张|本|页|杯|步|度|\u00B0[CF]?|kg|g|km|m|cm|mm|ml|l|kb|mb|gb|h|hrs?|hours?|min|mins|minutes?|s|days?|pcs|people|points?|pts|steps|miles?|lbs?)?$/i.exec(cell.normalize('NFKC').trim());
  const plain = m && numberIn(m[1]);
  return m && plain !== null ? plain * (m[2] ? (/k|千/i.test(m[2]) ? 1000 : 10_000) : 1) : null;
};
/** The columns where most cells below the heading are numbers. */
export const numberColumns = (all: readonly (readonly string[])[], rows = underTitle(all)): number[] =>
  (rows[0] ?? []).map((_, i) => i).filter((i) => { const cells = rows.slice(1).map((r) => r[i] ?? '').filter((c) => c.trim()); return cells.length > 1 && cells.filter((c) => amountIn(c) !== null).length > cells.length / 2; });

/** The column that names the rows: not of numbers, and with the most different things in it. */
export function nameColumn(all: readonly (readonly string[])[]): number {
  const [rows, numbers] = [underTitle(all), numberColumns(all)];
  const kinds = (i: number) => new Set(rows.slice(1).map((r) => (r[i] ?? '').trim()).filter(Boolean)).size;
  return (rows[0] ?? []).map((_, i) => i).filter((i) => !numbers.includes(i)).reduce((best, i) => (best < 0 || kinds(i) > kinds(best) ? i : best), -1);
}

export const CHART_MOST = 40;
/** What is drawn: the rows with a number in that column, without a total at the foot. */
export function points(table: readonly (readonly string[])[], label: number, value: number): { name: string; n: number }[] {
  const under = underTitle(table).slice(1);
  const all = (under.length > 2 && isTotal(under.at(-1)) ? under.slice(0, -1) : under).flatMap((r) => { const n = amountIn(r[value] ?? ''); return n === null ? [] : [{ name: (r[label] ?? '').trim(), n }]; });
  const last = all.at(-1);
  return (last && all.length > 2 && /\u5408\u8BA1|\u603B\u8BA1|\u5C0F\u8BA1|\u5171\u8BA1|\u603B\u548C|\b(?:(?:sub-?)?totals?|sum)\b/i.test(last.name) ? all.slice(0, -1) : all).slice(0, CHART_MOST);
}

const safe = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const cut = (s: string, most: number) => ([...s].length > most ? `${[...s].slice(0, most - 1).join('')}\u2026` : s);
const said = (n: number) => String(Math.round(n * 100) / 100).replace(/\B(?=(\d{3})+(?!\d))(?<!\.\d*)/g, ',');

/** Bars lie on their side, so that long names can be read; a line goes from left to right in the table's own order. */
export function chartSvg(kind: ChartKind, title: string, unit: string, list: readonly { name: string; n: number }[], ink = '#2f6f9a'): string {
  const text = (x: number, y: number, s: string, more = '') => `<text x="${x}" y="${y}" ${more}>${safe(s)}</text>`;
  const head = text(24, 38, title, 'font-size="22" font-weight="700" fill="#22303a"') + text(24, 62, unit, 'font-size="14" fill="#5b6b75"');
  const [low, high] = [Math.min(0, ...list.map((p) => p.n)), Math.max(0, ...list.map((p) => p.n))];
  const span = high - low || 1;
  if (kind === 'bars') {
    const h = 34;
    const height = 90 + list.length * h + 20;
    const x = (n: number) => 210 + ((n - low) / span) * 480;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 ${height}" width="800" height="${height}" font-family="'Microsoft YaHei','Segoe UI',sans-serif"><rect width="800" height="${height}" fill="#fff"/>${head}${list.map((p, i) => {
      const y = 84 + i * h;
      const [a, b] = [Math.min(x(0), x(p.n)), Math.max(x(0), x(p.n))];
      return text(200, y + 18, cut(p.name, 14), 'font-size="14" text-anchor="end" fill="#22303a"') + `<rect x="${a.toFixed(1)}" y="${y + 3}" width="${Math.max(1, b - a).toFixed(1)}" height="22" fill="${ink}"/>` + text(b + 8, y + 19, said(p.n), 'font-size="14" fill="#22303a"');
    }).join('')}<rect x="${x(0).toFixed(1)}" y="80" width="1" height="${list.length * h + 4}" fill="#8a979f"/></svg>`;
  }
  const at = (i: number) => 60 + (list.length > 1 ? (i / (list.length - 1)) * 680 : 340);
  const y = (n: number) => 380 - ((n - low) / span) * 270;
  const every = Math.ceil(list.length / 10);
  const top = list.reduce((a, p, i) => (p.n > list[a].n ? i : a), 0);
  // The highest and the last have their numbers written: all of them would run into each other.
  const marked = new Set(list.length <= 12 ? list.keys() : [top, list.length - 1]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 430" width="800" height="430" font-family="'Microsoft YaHei','Segoe UI',sans-serif"><rect width="800" height="430" fill="#fff"/>${head}<rect x="50" y="${y(0).toFixed(1)}" width="700" height="1" fill="#8a979f"/><polyline points="${list.map((p, i) => `${at(i).toFixed(1)},${y(p.n).toFixed(1)}`).join(' ')}" fill="none" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>${list.map((p, i) =>
    (marked.has(i) ? `<circle cx="${at(i).toFixed(1)}" cy="${y(p.n).toFixed(1)}" r="5" fill="${ink}"/>` + text(at(i), y(p.n) - 12, said(p.n), 'font-size="13" text-anchor="middle" fill="#22303a"') : '') + (i % every === 0 ? text(at(i), 408, cut(p.name, 8), 'font-size="13" text-anchor="middle" fill="#5b6b75"') : '')).join('')}</svg>`;
}
