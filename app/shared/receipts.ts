import { inDigits } from './datesin';
import { itemsIn, saysWhen, type Booking } from './bookings';

/** A receipt or a quote of one's own (D8): what, how many, at how much, added up. Under `desk.receipts`. Sums in hundredths. Pure. */
export type Sold = { what: string; n: number; unit?: string; /** For one. */ each: number };
export type Receipt = { /** r<time> */ id: string; quote?: true; no: string; day: string; to: string; lines: Sold[]; /** Taken off. */ off?: number; /** 0 for nothing yet; without it nothing is said of paying. */ paid?: number; note?: string };
/** Who gives it, printed on every one. */
export type Giver = { name: string; tel: string; note: string };
export type Receipts = { list: Receipt[]; giver: Giver };
export const [RECEIPTS_MOST, SOLD_MOST] = [1000, 40];
export const emptyReceipts = (): Receipts => ({ list: [], giver: { name: '', tel: '', note: '' } });
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const sumOk = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 1e10;
const many = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 1e6;
const readSold = (v: Partial<Sold> | null | undefined): Sold[] => (v && words(v.what, 60) && many(v.n) && sumOk(v.each) ? [{ what: words(v.what, 60), n: Math.round(v.n * 1000) / 1000, ...(words(v.unit, 8) ? { unit: words(v.unit, 8) } : {}), each: v.each }] : []);
export function readReceipt(v: unknown): Omit<Receipt, 'id'> | null {
  const r = (v && typeof v === 'object' ? v : {}) as Partial<Receipt>;
  const lines = (Array.isArray(r.lines) ? r.lines : []).flatMap(readSold).slice(0, SOLD_MOST);
  if (!lines.length || !dayOk(r.day)) return null;
  const note = words(r.note, 200);
  return { ...(r.quote === true ? { quote: true as const } : {}), no: words(r.no, 24), day: r.day, to: words(r.to, 40), lines, ...(sumOk(r.off) && r.off ? { off: r.off } : {}), ...(sumOk(r.paid) ? { paid: r.paid } : {}), ...(note ? { note } : {}) };
}
export function readReceipts(v: unknown): Receipts {
  const r = (v && typeof v === 'object' ? v : {}) as Partial<Receipts>;
  const g = (r.giver && typeof r.giver === 'object' ? r.giver : {}) as Partial<Giver>;
  return { list: (Array.isArray(r.list) ? r.list : []).flatMap((x): Receipt[] => { const one = readReceipt(x); return one && /^r\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...one }] : []; }).slice(-RECEIPTS_MOST), giver: { name: words(g.name, 40), tel: words(g.tel, 40), note: words(g.note, 100) } };
}
export const lineSum = (l: Sold): number => Math.round(l.n * l.each);
export const sumOf = (r: Pick<Receipt, 'lines' | 'off'>): number => Math.max(0, r.lines.reduce((n, l) => n + lineSum(l), 0) - (r.off ?? 0));
export const toPay = (r: Pick<Receipt, 'lines' | 'off' | 'paid'>): number => Math.max(0, sumOf(r) - (r.paid ?? 0));
/** Those said not to be paid in full, the oldest first. A quote is owed nothing. */
export const unpaid = (all: readonly Receipt[]): Receipt[] => all.filter((r) => !r.quote && r.paid !== undefined && toPay(r) > 0).sort((a, b) => a.day.localeCompare(b.day));
/** The next of a day: 20261229-01, 20261229-02. */
export function nextNo(all: readonly Receipt[], day: string): string {
  const head = `${day.replaceAll('-', '')}-`;
  const last = all.reduce((n, r) => (r.no.startsWith(head) ? Math.max(n, Number(r.no.slice(head.length)) || 0) : n), 0);
  return `${head}${String(last + 1).padStart(2, '0')}`;
}
const SUM = '[\\u00A5\\uFFE5$\\u00A3\\u20AC]?\\s*(\\d+(?:\\.\\d{1,2})?)\\s*(?:\\u5143|\\u5757|yuan|rmb)?';
/** "曲奇 2 盒 28", "2 cakes @ 15.50": the last number is what one costs, unless it says it is for all of them ("共 56", "= 56"). A price alone is for one. */
export function soldIn(line: string): Sold | null {
  const text = inDigits(line.normalize('NFKC')).replace(/(\d),(?=\d{3}(?!\d))/g, '$1').trim();
  const m = new RegExp(`^(.+?)(?:\\s+|(?<=[^\\d.\\s])|[,\\uFF0C@\\u00D7*]\\s*)(?:(\\u5171|\\u5408\\u8BA1|\\u603B\\u5171|=|total|in all)\\s*|(?:@|\\u00D7|x|\\*|\\u5355\\u4EF7|\\u6BCF[^\\d\\s\\u00A5]{0,2}|each|at)\\s*)?${SUM}(?:\\s*(?:each|/\\s*\\S{1,3}))?$`, 'i').exec(text);
  if (!m) return null;
  const before = m[1].replace(/[\s,\uFF0C@\u00D7*x=:\uFF1A]+$/, '').trim();
  // "2 cakes": the number first, as in English.
  const lead = saysWhen(before) ? null : /^(\d+(?:\.\d+)?)\s*(?:x\s+|\u00D7\s*)?(?=[a-z])(.+)$/i.exec(before);
  const it = lead ? { name: lead[2].trim(), n: Number(lead[1]), unit: '' } : itemsIn(before)[0];
  if (!it?.name || !(it.n > 0)) return null;
  const sum = Math.round(Number(m[3]) * 100);
  const each = m[2] ? sum / it.n : sum;
  // For all of them, and not to be shared out to the last hundredth: one line of the whole.
  return readSold(Number.isInteger(each) ? { what: it.name, n: it.n, unit: it.unit, each } : { what: before, n: 1, each: sum })[0] ?? null;
}
/** What was ordered and picked up, made out as a receipt: one thing with its price for one, several as they were said, for the whole. */
export function fromBooking(b: Booking, day: string): Omit<Receipt, 'id' | 'no'> | null {
  if (!b.sum) return null;
  const items = itemsIn(b.what);
  const one = items.length === 1 && Number.isInteger(b.sum / items[0].n) ? { what: items[0].name, n: items[0].n, ...(items[0].unit ? { unit: items[0].unit } : {}), each: b.sum / items[0].n } : { what: b.what, n: 1, each: b.sum };
  const paid = b.came ? b.sum : b.paid ?? 0;
  return { day, to: b.who, lines: readSold(one), paid };
}
