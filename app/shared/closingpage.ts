import { rangesOf, type Ask, type AskKind, type Book, type KindSum, type PhotoOf } from './closing';
import { money } from './echo';
import { dateFormat, fill, locale, strings } from './i18n';
import { isIn } from './purse';
import { dayName, safe } from './receiptpage';
import { hoursOf, type Work } from './worktime';

/** A closed month on paper (docs/closing.md): the page one reads first, and the tables with every line. Pure. */
const C = strings.ui.closing;
const F = C.file;
const KINDS = strings.ui.purse.kinds;
/** As many as leave the first page one page. */
const [OPEN_SHOWN, OWED_SHOWN, LINES_SHOWN] = [10, 8, 18];
export const monthName = (month: string) => dateFormat({ year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
export const dayShort = (day: string) => dateFormat({ month: 'short', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const hours = (minutes: number) => fill(strings.ui.worktime.hours, { n: String(hoursOf(minutes)) });

/** What is asked, in words. */
export function askWords(a: Ask): string {
  const of = { day: a.day ? dayShort(a.day) : '', who: a.who || C.nameless, what: a.what ?? '', sum: a.sum === undefined ? '' : money(a.sum), hours: hours(a.minutes ?? 0), n: String(a.n ?? 0) };
  if (a.kind === 'notIn') return fill(a.row?.is.sum ? C.asks.notIn : C.asks.notInNo, { what: [a.day && dayShort(a.day), a.what, a.row?.is.sum].filter(Boolean).join(' ') || C.nameless });
  if (a.kind === 'twice') return fill(C.asks.twice, { ...of, what: a.what || C.nameless });
  return fill(C.asks[a.kind], of);
}
/** Said to be right as it is, in the words of the button that says so. */
export const fineWords = (kind: AskKind): string => {
  const A = C.act;
  return ({ noTakings: A.shut, twice: A.both, noWords: A.noNeed, notIn: A.skip, notBooked: A.inTakings, noPrice: A.free, noRate: A.free, notBilled: A.noBill, count: A.right } as Partial<Record<AskKind, string>>)[kind] ?? C.openBare;
};
const answer = (a: Book['asks'][number]) => (a.said === null ? F.unanswered : a.said === 'fine' ? fineWords(a.kind) : a.said.open ? fill(C.openFor, { why: a.said.open }) : C.openBare);
/** Not settled: left open, or never answered. */
export const openOnes = (b: Pick<Book, 'asks'>) => b.asks.filter((a) => a.said !== 'fine');
const numbers = (lines: readonly number[]) => rangesOf(lines).join(strings.app.listSeparator);
const fewNumbers = (lines: readonly number[]) => { const all = rangesOf(lines); return all.length > LINES_SHOWN ? fill(F.manyLines, { list: all.slice(0, LINES_SHOWN).join(strings.app.listSeparator), n: String(lines.length) }) : numbers(lines); };

/** The name of a photo, without its ending: the lines copied from it, and the day it was handed in. */
export const photoName = (p: PhotoOf): string => { const lines = rangesOf(p.lines).join('+'); return fill(F.photo, { lines: lines.length > 40 ? `${lines.slice(0, 40).replace(/[+-]\d*$/, '')}\u2026` : lines, date: p.date }); };

type Cell = string | number | null;
type Column = { header: string; width?: number; format?: 'text' | 'number' | 'money' | 'date' };
export type Table = { name: string; columns: Column[]; rows: Cell[][]; freezeHeader: true };
const m2 = (n: number) => n / 100;
const cols = (heads: readonly string[], of: readonly [number, Column['format']?][]): Column[] => heads.map((header, i) => ({ header, width: of[i][0], ...(of[i][1] ? { format: of[i][1] } : {}) }));
/** The workbook: every line with its number, and a sheet for each of the other books that has something in the month. `photos`: the names the photos were given, by work. */
export function tablesOf(b: Book, work: readonly Work[], photos: ReadonlyMap<string, readonly string[]>): Table[] {
  const H = F.heads;
  const shown = new Map(b.photos.filter((p) => p.goes).flatMap((p) => p.lines.map((n) => [n, (photos.get(p.work) ?? []).join('; ')] as const)));
  const sheets: Table[] = [{
    name: F.sheets.lines, freezeHeader: true, columns: cols(H.lines, [[7, 'number'], [12, 'date'], [13, 'money'], [13, 'money'], [14], [36], [34]]),
    rows: [...b.lines.map((l): Cell[] => [l.n, l.day, isIn(l.kind) ? m2(l.sum) : null, isIn(l.kind) ? null : m2(l.sum), KINDS[l.kind], l.note ?? '', shown.get(l.n) ?? '']), [null, F.total, m2(b.sums.in), m2(b.sums.out), null, null, null]],
  }];
  if (b.kinds.length) sheets.push({ name: F.sheets.kinds, freezeHeader: true, columns: cols(H.kinds, [[16], [13, 'money'], [13, 'money'], [70]]), rows: [...b.kinds.map((k): Cell[] => [KINDS[k.kind], k.into ? m2(k.sum) : null, k.into ? null : m2(k.sum), numbers(k.lines)]), [F.total, m2(b.sums.in), m2(b.sums.out), null]] });
  if (b.invoices.length) sheets.push({ name: F.sheets.receipts, freezeHeader: true, columns: cols(H.receipts, [[16], [12, 'date'], [20], [36], [13, 'money'], [13, 'money'], [13, 'money']]), rows: b.invoices.map((r) => [r.no, r.day, r.who, r.what, m2(r.sum), r.paid === null ? F.unsaid : m2(r.paid), r.paid === null ? F.unsaid : m2(r.left)]) });
  if (b.owing.length) sheets.push({ name: F.sheets.owing, freezeHeader: true, columns: cols(H.owing, [[20], [16], [12, 'date'], [13, 'money']]), rows: b.owing.map((r) => [r.who, r.no, r.day, m2(r.sum)]) });
  if (b.orders.length) sheets.push({ name: F.sheets.orders, freezeHeader: true, columns: cols(H.orders, [[20], [40], [12, 'date'], [13, 'money']]), rows: b.orders.map((o) => [o.who, o.what, o.came!, o.sum ? m2(o.sum) : F.unsaid]) });
  if (work.length) sheets.push({ name: F.sheets.hours, freezeHeader: true, columns: cols(H.hours, [[16], [20], [36, undefined], [10, 'number']]), rows: [...work.map((w): Cell[] => [w.day, w.who, w.what ?? '', hoursOf(w.minutes)]), [], [...H.hoursOf], ...b.hours.map((h): Cell[] => [h.who, hoursOf(h.minutes), h.sum === null ? F.unsaid : m2(h.sum)])] });
  if (b.stock.length) sheets.push({ name: F.sheets.stock, freezeHeader: true, columns: cols(H.stock, [[28], [18, 'number'], [8], [14, 'number'], [14, 'number']]), rows: [...b.stock.map((s): Cell[] => [s.name, s.n, s.unit, s.came, s.went]), ...(b.stock.some((s) => !s.sure) ? [[], [F.notSure]] : [])] });
  if (b.asks.length) sheets.push({ name: F.sheets.asks, freezeHeader: true, columns: cols(H.asks, [[60], [44]]), rows: b.asks.map((a) => [askWords(a), answer(a)]) });
  return sheets;
}

/** The names of what is in the folder; those there is nothing for are left out. */
export const namesOf = (b: Book, photos: number) => ({ first: `${F.first}.pdf`, table: `${F.table}.xlsx`, ...(b.invoices.length ? { receipts: `${F.receipts}.pdf` } : {}), ...(photos ? { photos: F.photos } : {}) });
/** What the folder is called: the month as figures first, so that a year of them stands in order. */
export const folderOf = (b: Book): string => [b.month, F.folder, b.giver].filter(Boolean).join(' ');

/** One page for somebody who was not there: what came in, what went out and by which lines, who still owes, what is open, and what lies where. */
export function firstPage(b: Book, photos: number): string {
  const kinds = (title: string, of: readonly KindSum[], sum: number) => (of.length ? `<h2>${safe(title)} <b>${money(sum)}</b></h2><table><tr><th>${safe(F.kind)}</th><th class="n">${safe(F.sum)}</th><th>${safe(F.lines)}</th></tr>${of.map((k) => `<tr><td>${safe(KINDS[k.kind])}</td><td class="n">${money(k.sum)}</td><td class="at">${safe(fewNumbers(k.lines))}</td></tr>`).join('')}</table>` : '');
  const open = openOnes(b);
  const names = namesOf(b, photos);
  const more = (all: number, most: number) => (all > most ? `<li>${safe(fill(F.more, { n: String(all - most) }))}</li>` : '');
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(fill(F.heading, { month: monthName(b.month) }))}</title><style>@page { size: A4; margin: 14mm 16mm; } body { margin: 0; color: #1d1813; font: 9.5pt/1.45 "Microsoft YaHei", "Segoe UI", sans-serif; } h1 { margin: 0; font-size: 18pt; } .sums { display: flex; gap: 12mm; margin: 4mm 0 2mm; padding: 3mm 0; border: solid #8a7a66; border-width: .3mm 0; } .sums b { display: block; font-size: 15pt; } h2 { margin: 4mm 0 1mm; font-size: 11pt; } table { width: 100%; border-collapse: collapse; } th, td { padding: .7mm 2mm .7mm 0; border-bottom: .15mm solid #c9bba6; text-align: left; vertical-align: top; } th { font-weight: normal; color: #6b5a47; } .n { width: 30mm; text-align: right; padding-right: 8mm; white-space: nowrap; } td:first-child, th:first-child { width: 42mm; } ul { margin: 0; padding-left: 5mm; } p { margin: 1.5mm 0; } .hint { color: #6b5a47; }</style>
<h1>${safe(b.giver ? fill(F.of, { name: b.giver, month: monthName(b.month) }) : fill(F.heading, { month: monthName(b.month) }))}</h1><p class="hint">${safe(fill(F.read, { day: dayName(b.today) }))}</p>
<div class="sums">${[b.sums.in, b.sums.out, b.sums.left].map((n, i) => `<div>${safe(F.sums[i])}<b>${money(n)}</b></div>`).join('')}</div>
${kinds(F.into, b.kinds.filter((k) => k.into), b.sums.in)}${kinds(F.out, b.kinds.filter((k) => !k.into), b.sums.out)}
<p class="hint">${safe(F.only)}${locale().startsWith('zh') ? '' : ' '}${safe(F.noTax)}</p>
${b.owing.length ? `<h2>${safe(F.owing)} <b>${money(b.owing.reduce((n, r) => n + r.sum, 0))}</b></h2><ul>${b.owing.slice(0, OWED_SHOWN).map((r) => `<li>${safe(fill(r.no ? F.owingLine : F.owingBare, { who: r.who || C.nameless, day: dayName(r.day), no: r.no }))} <b>${money(r.sum)}</b></li>`).join('')}${more(b.owing.length, OWED_SHOWN)}</ul>` : ''}
<h2>${safe(F.open)}</h2>${open.length ? `<ul>${open.slice(0, OPEN_SHOWN).map((a) => `<li>${safe(askWords(a))}${a.said && a.said !== 'fine' && a.said.open ? ` <span class="hint">${safe(fill(C.openFor, { why: a.said.open }))}</span>` : ''}</li>`).join('')}${more(open.length, OPEN_SHOWN)}</ul>` : `<p>${safe(F.openNone)}</p>`}
<h2>${safe(F.inside)}</h2><ul><li>${safe(names.table)} <span class="hint">${safe(F.insideOf.table)}</span></li>${names.receipts ? `<li>${safe(names.receipts)} <span class="hint">${safe(fill(F.insideOf.receipts, { n: String(b.invoices.length) }))}</span></li>` : ''}${names.photos ? `<li>${safe(names.photos)} <span class="hint">${safe(fill(F.insideOf.photos, { n: String(photos) }))}</span></li>` : ''}</ul></html>`;
}
