import type { Booking } from './bookings';
import type { Copied } from './copied';
import type { Desk } from './desk';
import { fill, LOCALES } from './i18n';
import { monthsFrom } from './month';
import { billKind, IN_KINDS, isIn, kindOf, OUT_KINDS, type PurseKind, type PurseLine } from './purse';
import { sumOf, toPay, unpaid, type Receipt } from './receipts';
import { MOVES_MOST, type Stock } from './stock';
import { byWho, inMonth } from './worktime';

/**
 * A month closed at the counting house (docs/closing.md): what the books of that month still lack, each settled on the spot, said to be
 * right as it is, or left open on purpose; and then all of it in one folder for whoever keeps the accounts. Under `desk.closing`. It adds up
 * and sorts, and works out no tax. Only the small accounts are added up into what came in and went out: invoices, hours, orders and stock
 * stand beside them. Every line that goes has a number, and every sum names the numbers it is made of. Sums in hundredths. Pure.
 */
export type MonthClose = {
  /** Left open on purpose, by what was asked, and why. */ open: Record<string, string>; /** Said to be right as it is. */ fine: string[];
  /** Lines, questions and photos one has decided on by themselves, whatever is said of their kind before or after: true goes along. */ apart: Record<string, boolean>;
  /** The day it was closed, the kinds kept at home then, and each line that went with its sum, less than nothing for money out. */
  closed?: string; without?: PurseKind[]; had?: Record<string, number>;
};
export type Closing = { /** The days of the week money is taken on, 1 for Monday; not set, they are guessed from the month. */ days?: number[]; /** Kinds that stay at home. */ without: PurseKind[]; months: Record<string, MonthClose> };
/** What is spent at the doctor's is nobody's business, unless one says so. */
export const emptyClosing = (): Closing => ({ without: ['health'], months: {} });
export const [WHY_CHARS, KEYS_MOST, MONTHS_MOST] = [80, 2000, 240];
export const monthOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-(?:0[1-9]|1[0-2])$/.test(v);
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const keysOf = (v: unknown): string[] => [...new Set((Array.isArray(v) ? v : []).filter((k): k is string => typeof k === 'string' && /^[\w:.-]{1,120}$/.test(k)))].slice(0, KEYS_MOST);
const why = (v: unknown) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, WHY_CHARS).join('') : '');
export const kindsIn = (v: unknown): PurseKind[] => [...OUT_KINDS, ...IN_KINDS].filter((k) => Array.isArray(v) && v.includes(k));
export const daysIn = (v: unknown): number[] => [1, 2, 3, 4, 5, 6, 7].filter((d) => Array.isArray(v) && v.includes(d));
const emptyMonth = (): MonthClose => ({ open: {}, fine: [], apart: {} });
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export function readClosing(v: unknown): Closing {
  const c = isObject(v) ? v : {};
  const months = Object.entries(isObject(c.months) ? c.months : {}).filter(([m, x]) => monthOk(m) && isObject(x)).sort(([a], [b]) => a.localeCompare(b)).slice(-MONTHS_MOST).flatMap(([m, x]): [string, MonthClose][] => {
    const of = x as Record<string, unknown>;
    const open = isObject(of.open) ? of.open : {};
    const apart = isObject(of.apart) ? of.apart : {};
    const one: MonthClose = {
      open: Object.fromEntries(keysOf(Object.keys(open)).map((k) => [k, why(open[k])])), fine: keysOf(of.fine), apart: Object.fromEntries(keysOf(Object.keys(apart)).map((k) => [k, apart[k] === true])),
      ...(dayOk(of.closed) ? { closed: of.closed, without: kindsIn(of.without), had: Object.fromEntries(Object.entries(isObject(of.had) ? of.had : {}).filter((e): e is [string, number] => /^a\d{1,16}$/.test(e[0]) && Number.isInteger(e[1]))) } : {}),
    };
    return one.closed || one.fine.length || Object.keys(one.apart).length || Object.keys(one.open).length ? [[m, one]] : [];
  });
  return { ...(Array.isArray(c.days) ? { days: daysIn(c.days) } : {}), without: Array.isArray(c.without) ? kindsIn(c.without) : emptyClosing().without, months: Object.fromEntries(months) };
}

/** What the staff copied off a photo, by the work it was done in (copied.ts). */
export type Papers = readonly { work: string; title: string; /** The day it was done. */ date: string; rows: readonly Copied[]; /** How many things on it were not copied, medicines among them. */ left?: number; /** Nothing was handed in with it: it was done in a folder of the user's own, whose files are theirs. */ bare?: true }[];
/** The thing in the counting house whose book it is, in the order one goes round. */
export const STOPS = ['shelf', 'table', 'orderbook', 'timecards', 'workbench'] as const;
export type StopId = (typeof STOPS)[number];
export type AskKind = 'noTakings' | 'twice' | 'noWords' | 'notIn' | 'bill' | 'owed' | 'unsaid' | 'notBooked' | 'order' | 'noPrice' | 'noRate' | 'notBilled' | 'count';
export type Ask = { key: string; at: StopId; kind: AskKind; /** Of the line, the receipt, the order or the bill. */ id?: string; day?: string; who?: string; what?: string; sum?: number; into?: boolean; /** Still to be paid for, of somebody's hours. */ minutes?: number; n?: number; row?: Copied };

const DAY = 86_400_000;
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
const weekday = (day: string) => ((new Date(utc(day)).getUTCDay() + 6) % 7) + 1;
export const lastDay = (month: string): string => new Date(utc(`${monthsFrom(month, 1)}-01`) - DAY).toISOString().slice(0, 10);
const plus = (day: string, n: number) => new Date(utc(day) + n * DAY).toISOString().slice(0, 10);
const same = (a = '', b = '') => a.trim().toLowerCase() === b.trim().toLowerCase();
const daysOf = (month: string, until: string): string[] => Array.from({ length: Number(lastDay(month).slice(8)) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`).filter((d) => d <= until);
/** Money that came in by itself; what came back is none. */
const takings = (l: PurseLine) => isIn(l.kind) && l.kind !== 'refund';

/** The days of the week the shop takes money on, seen from the month: most of them, and twice at the least. Nobody paid now and then has any. */
export function guessDays(desk: Desk, month: string, today: string): number[] {
  const taken = new Set(desk.purse.filter((l) => l.day.startsWith(month) && takings(l)).map((l) => l.day));
  if (taken.size < 8) return [];
  const all = daysOf(month, today);
  return [1, 2, 3, 4, 5, 6, 7].filter((w) => { const of = all.filter((d) => weekday(d) === w); const hit = of.filter((d) => taken.has(d)).length; return hit >= 2 && hit * 2 >= of.length; });
}
export const tradingDays = (desk: Desk, month: string, today: string): number[] => desk.closing.days ?? guessDays(desk, month, today);

/** Where a line in the accounts was copied from: the work, and which of its lines. */
const fromOf = (work: string, i: number) => `${work}:${i}`;
/** The lines of these papers that are in the accounts, by where they came from, or else, copied in before that was kept, by day and sum. */
function broughtIn(desk: Desk, papers: Papers): Map<string, PurseLine> {
  const by = new Map(desk.purse.flatMap((l) => (l.from ? [[l.from, l] as const] : [])));
  const free = desk.purse.filter((l) => !l.from);
  for (const p of papers) {
    p.rows.forEach((r, i) => {
      if (r.book !== 'purse' || by.has(fromOf(p.work, i))) return;
      const at = free.findIndex((l) => l.day === r.is.day && l.sum === Math.round(Number(r.is.sum) * 100) && isIn(l.kind) === isIn(r.is.kind as PurseKind));
      if (at >= 0) by.set(fromOf(p.work, i), free.splice(at, 1)[0]);
    });
  }
  return by;
}

/** All that the books of a month leave to ask, by book and then by day, whether it has been answered or not. */
export function asksOf(desk: Desk, month: string, today: string, papers: Papers): Ask[] {
  const end = [lastDay(month), today].sort()[0];
  const here = (day?: string) => !!day && day.startsWith(month) && day <= end;
  const out: Ask[] = [];
  const mine = desk.purse.filter((l) => l.day.startsWith(month));

  const trades = tradingDays(desk, month, today);
  const taken = new Set(mine.filter(takings).map((l) => l.day));
  for (const day of daysOf(month, end)) if (trades.includes(weekday(day)) && !taken.has(day)) out.push({ key: `day:${day}`, at: 'shelf', kind: 'noTakings', day });
  const had = broughtIn(desk, papers);
  for (const p of papers) {
    p.rows.forEach((row, i) => {
      if (row.book === 'purse' && !had.has(fromOf(p.work, i)) && here(row.is.day || p.date)) out.push({ key: `row:${fromOf(p.work, i)}`, at: 'shelf', kind: 'notIn', day: row.is.day || undefined, what: row.is.what, id: fromOf(p.work, i), row });
    });
  }
  const seen = new Map<string, PurseLine>();
  for (const l of mine) {
    const as = [l.day, l.sum, l.kind, l.note?.toLowerCase() ?? ''].join('|');
    const before = seen.get(as);
    if (before) out.push({ key: `twice:${before.id}:${l.id}`, at: 'shelf', kind: 'twice', id: l.id, day: l.day, what: l.note, sum: l.sum, into: isIn(l.kind) });
    seen.set(as, l);
  }
  for (const l of mine) if (!l.note && l.kind === 'other') out.push({ key: `words:${l.id}`, at: 'shelf', kind: 'noWords', id: l.id, day: l.day, sum: l.sum });
  for (const d of desk.bills) if (d.day <= end && d.day >= `${month}-01`) out.push({ key: `bill:${d.id}:${d.day}`, at: 'shelf', kind: 'bill', id: d.id, day: d.day, what: d.text, sum: d.sum });

  const made = desk.receipts.list.filter((r) => !r.quote && here(r.day));
  for (const r of made) {
    const one = { at: 'table' as const, id: r.id, day: r.day, who: r.to || r.no, what: r.lines.map((l) => l.what).join(' ') };
    if (r.paid === undefined) out.push({ ...one, key: `unsaid:${r.id}`, kind: 'unsaid', sum: sumOf(r) });
    else if (toPay(r) > 0) out.push({ ...one, key: `owed:${r.id}`, kind: 'owed', sum: toPay(r) });
    // Where the takings of a day are one line, what an invoice brought is in them.
    else if (sumOf(r) && !trades.length && !desk.purse.some((l) => takings(l) && l.sum === sumOf(r) && l.day >= plus(r.day, -62))) out.push({ ...one, key: `booked:${r.id}`, kind: 'notBooked', sum: sumOf(r) });
  }

  for (const b of desk.bookings) {
    const one = { at: 'orderbook' as const, id: b.id, day: b.day, who: b.who, what: b.what, sum: b.sum };
    if (!b.came && here(b.day)) out.push({ ...one, key: `order:${b.id}`, kind: 'order' });
    if (here(b.came) && !b.sum) out.push({ ...one, day: b.came, key: `price:${b.id}`, kind: 'noPrice' });
  }

  for (const w of byWho(inMonth(desk.worktime.list, month), desk.worktime.rates, desk.worktime)) {
    const one = { at: 'timecards' as const, who: w.who, sum: w.sum ?? undefined, minutes: w.bill ?? w.minutes };
    if ((w.bill ?? w.minutes) === 0) continue;
    if (w.sum === null) out.push({ ...one, key: `rate:${hashed(w.who)}`, kind: 'noRate' });
    else if (!billed(desk.receipts.list, w.who, w.sum, month)) out.push({ ...one, key: `billed:${hashed(w.who)}`, kind: 'notBilled' });
  }

  if (desk.stock.length) out.push({ key: 'count', at: 'workbench', kind: 'count', n: desk.stock.length });
  const order = (a: Ask) => STOPS.indexOf(a.at);
  return out.sort((a, b) => order(a) - order(b));
}
/** A name as part of a key: letters of any language, in figures. */
const hashed = (name: string) => [...name.toLowerCase()].reduce((n, c) => (n * 31 + c.codePointAt(0)!) % 0x1fffffffffff, 7).toString(36);
const monthIn = (locale: string, month: string) => new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
/** Whether the hours are on an invoice: one that says so, or one of that very sum made out since. */
const billed = (all: readonly Receipt[], who: string, sum: number, month: string) => all.some((r) => !r.quote && same(r.to, who) && r.day >= `${month}-01`
  && (r.lines.some((l) => Object.entries(LOCALES).some(([lang, L]) => l.what === fill(L.ui.worktime.billLine, { month: monthIn(lang, month) }))) || (sumOf(r) === sum && r.day <= plus(lastDay(month), 31))));

export const closeOf = (desk: Desk, month: string): MonthClose => desk.closing.months[month] ?? emptyMonth();
export function stillAsked(desk: Desk, month: string, today: string, papers: Papers): Ask[] {
  const m = closeOf(desk, month);
  return asksOf(desk, month, today, papers).filter((a) => !(a.key in m.open) && !m.fine.includes(a.key));
}

export type Line = PurseLine & { /** Its number in the month, as it stands in the table. */ n: number };
/** The lines of a month that go to whoever keeps the accounts, by day, with their numbers. */
export function linesOf(desk: Desk, month: string): Line[] {
  const m = closeOf(desk, month);
  return desk.purse.map((l, i) => ({ l, i })).filter(({ l }) => l.day.startsWith(month) && goes(desk, month, l, m)).sort((a, b) => a.l.day.localeCompare(b.l.day) || a.i - b.i).map(({ l }, i) => ({ ...l, n: i + 1 }));
}
const goes = (desk: Desk, month: string, l: PurseLine, m = closeOf(desk, month)) => m.apart[l.id] ?? !(m.without ?? desk.closing.without).includes(l.kind);
const signed = (l: PurseLine) => (isIn(l.kind) ? l.sum : -l.sum);
/** What has changed in the accounts of a month since it was closed. */
export function diffOf(desk: Desk, month: string): { added: Line[]; changed: Line[]; gone: number } {
  const had = closeOf(desk, month).had ?? {};
  const now = linesOf(desk, month);
  return { added: now.filter((l) => !(l.id in had)), changed: now.filter((l) => l.id in had && had[l.id] !== signed(l)), gone: Object.keys(had).filter((id) => !now.some((l) => l.id === id)).length };
}

/** What a change says about the closing, or null when there is nothing in it. */
export type ClosingChange =
  | { do: 'closingDays'; /** Null: to be guessed again. */ days: number[] | null } | { do: 'closingWithout'; kinds: PurseKind[] }
  | { do: 'closingSay'; month: string; keys: string[]; /** Null: to be asked again. */ as: 'open' | 'fine' | null; why?: string }
  | { do: 'closingApart'; month: string; id: string; /** Null: as its kind says. */ goes: boolean | null } | { do: 'closeMonth'; month: string } | { do: 'openMonth'; month: string };
export function closingChanged(desk: Desk, change: ClosingChange, today: string): Closing | null {
  const c = desk.closing;
  if (change.do === 'closingDays') { const { days: _, ...rest } = c; return change.days === null ? rest : { ...rest, days: daysIn(change.days) }; }
  if (change.do === 'closingWithout') return { ...c, without: kindsIn(change.kinds) };
  if (!monthOk(change.month)) return null;
  const m = closeOf(desk, change.month);
  const as = (next: MonthClose): Closing => readClosing({ ...c, months: { ...c.months, [change.month]: next } });
  switch (change.do) {
    case 'closingSay': {
      const keys = keysOf(change.keys);
      if (!keys.length) return null;
      const open = Object.fromEntries(Object.entries(m.open).filter(([k]) => !keys.includes(k)));
      const fine = m.fine.filter((k) => !keys.includes(k));
      return as({ ...m, open: change.as === 'open' ? { ...open, ...Object.fromEntries(keys.map((k) => [k, change.why ?? ''])) } : open, fine: change.as === 'fine' ? [...fine, ...keys] : fine });
    }
    case 'closingApart': {
      const [id] = keysOf([change.id]);
      const { [id]: _, ...rest } = m.apart;
      return id ? as({ ...m, apart: change.goes === null ? rest : { ...rest, [id]: change.goes === true } }) : null;
    }
    case 'closeMonth': return as({ ...m, closed: today, without: m.without ?? c.without, had: Object.fromEntries(linesOf(desk, change.month).map((l) => [l.id, signed(l)])) });
    case 'openMonth': { const { closed, without: _, had: __, ...rest } = m; return closed ? as(rest) : null; }
  }
}

/** In the first ten days of a month: the one before, when it is not closed yet and others were. */
export function closingWords(desk: Desk, today: string): string | null {
  const before = monthsFrom(today.slice(0, 7), -1);
  return Number(today.slice(8)) <= 10 && Object.values(desk.closing.months).some((m) => m.closed) && !desk.closing.months[before]?.closed && desk.purse.some((l) => l.day.startsWith(before)) ? before : null;
}

/** "3-5, 9": three in a row and more are written as one. */
export function rangesOf(lines: readonly number[]): string[] {
  const runs: number[][] = [];
  for (const n of lines) { const run = runs.at(-1); if (run && run.at(-1) === n - 1) run.push(n); else runs.push([n]); }
  return runs.flatMap((r) => (r.length > 2 ? [`${r[0]}-${r.at(-1)}`] : r.map(String)));
}
export type KindSum = { kind: PurseKind; into: boolean; sum: number; lines: number[] };
export type PhotoOf = { work: string; date: string; /** The lines copied from it that go. */ lines: number[]; /** It shows something that does not go along as well. */ mixed: boolean; goes: boolean };
export type StockLine = { name: string; unit: string; /** On the last day of the month. */ n: number; came: number; went: number; /** Nothing that came or went since has been forgotten. */ sure: boolean };
export type Book = {
  month: string; /** The day the books were read. */ today: string; until: string; giver: string; lines: Line[]; kinds: KindSum[]; sums: { in: number; out: number; left: number };
  invoices: { id: string; no: string; day: string; who: string; what: string; sum: number; /** Nothing is said of it. */ paid: number | null; left: number }[];
  /** All that is owed at the end of it, from before as well. */ owing: { who: string; no: string; day: string; sum: number }[];
  orders: Booking[]; hours: { who: string; minutes: number; sum: number | null }[]; stock: StockLine[]; photos: PhotoOf[];
  /** The questions that go along, and those that stay at home with the line they are about. */ asks: Asked[]; held: Asked[]; /** Lines kept at home. */ kept: number;
};
export type Asked = Ask & { /** It is about something kept at home. */ own: boolean; /** Left open and why, or said to be right; null when nobody has answered. */ said: { open: string } | 'fine' | null };
const two = (n: number) => Math.round(n * 100) / 100;
function stockLine(s: Stock, month: string): StockLine {
  const end = lastDay(month);
  const sum = (of: Stock['moves']) => two(of.reduce((n, m) => n + m.by, 0));
  const inIt = s.moves.filter((m) => m.day.startsWith(month));
  return { name: s.name, unit: s.unit, n: Math.max(0, two(s.n - sum(s.moves.filter((m) => m.day > end)))), came: sum(inIt.filter((m) => m.by > 0)), went: Math.abs(sum(inIt.filter((m) => m.by < 0))), sure: s.moves.length < MOVES_MOST || s.moves[0].day < `${month}-01` };
}
/** Everything that is handed over, added up. */
export function bookOf(desk: Desk, month: string, today: string, papers: Papers): Book {
  const m = closeOf(desk, month);
  const end = lastDay(month);
  const lines = linesOf(desk, month);
  const sum = (of: readonly { sum: number }[]) => of.reduce((n, l) => n + l.sum, 0);
  const [into, out] = [sum(lines.filter((l) => isIn(l.kind))), sum(lines.filter((l) => !isIn(l.kind)))];
  const kinds = [...IN_KINDS, ...OUT_KINDS].flatMap((kind): KindSum[] => { const of = lines.filter((l) => l.kind === kind); return of.length ? [{ kind, into: isIn(kind), sum: sum(of), lines: of.map((l) => l.n) }] : []; })
    .sort((a, b) => Number(b.into) - Number(a.into) || b.sum - a.sum);
  const had = broughtIn(desk, papers);
  const without = m.without ?? desk.closing.without;
  // A line copied down but in no book yet goes by its kind, and by its words where the kind says little.
  const homely = (r: Copied) => !!r.strange || without.includes(r.is.kind as PurseKind) || (r.is.kind === 'other' && without.includes(kindOf(r.is.what ?? '')));
  // A question about a line kept at home says as much as the line.
  const own = (a: Ask) => (a.kind === 'notIn' ? homely(a.row!) : a.kind === 'bill' ? without.includes(billKind(desk.purse, a.what!)) : (a.kind === 'twice' || a.kind === 'noWords') && !lines.some((l) => l.id === a.id));
  const home = (a: Ask) => !(m.apart[a.key] ?? !own(a));
  const asks = asksOf(desk, month, today, papers).map((a): Asked => ({ ...a, own: own(a), said: a.key in m.open ? { open: m.open[a.key] } : m.fine.includes(a.key) ? 'fine' : null }));
  const photos = papers.flatMap((p): PhotoOf[] => {
    if (p.bare) return [];
    const ids = p.rows.flatMap((_, i) => had.get(fromOf(p.work, i))?.id ?? []);
    const go = lines.filter((l) => ids.includes(l.id)).map((l) => l.n);
    if (!go.length) return [];
    // Every line on it counts: one kept at home in another month, one in no book, one left out on purpose in any
    // month, what is no money at all, and what the staff would not copy.
    const mixed = !!p.left || p.rows.some((r, i) => {
      const l = had.get(fromOf(p.work, i));
      const key = `row:${fromOf(p.work, i)}`;
      if (r.book !== 'purse') return r.book !== 'stock';
      if (l && !goes(desk, l.day.slice(0, 7), l)) return true;
      // A line that only has the same day and sum may be about something else.
      if (l?.from) return false;
      return homely(r) || Object.values(desk.closing.months).some((x) => x.fine.includes(key) || x.apart[key] === false);
    });
    return [{ work: p.work, date: p.date, lines: go, mixed, goes: m.apart[`photo:${p.work}`] ?? !mixed }];
  });
  return {
    month, today, until: end, giver: desk.receipts.giver.name, lines, kinds, sums: { in: into, out, left: into - out },
    invoices: desk.receipts.list.filter((r) => !r.quote && r.day.startsWith(month)).sort((a, b) => a.day.localeCompare(b.day) || a.no.localeCompare(b.no)).map((r) => ({ id: r.id, no: r.no, day: r.day, who: r.to, what: r.lines.map((l) => l.what).join(', '), sum: sumOf(r), paid: r.paid ?? null, left: r.paid === undefined ? 0 : toPay(r) })),
    owing: unpaid(desk.receipts.list).filter((r) => r.day <= end).map((r) => ({ who: r.to, no: r.no, day: r.day, sum: toPay(r) })),
    orders: desk.bookings.filter((b) => b.came?.startsWith(month)).sort((a, b) => a.came!.localeCompare(b.came!)),
    hours: byWho(inMonth(desk.worktime.list, month), desk.worktime.rates, desk.worktime).map(({ who, minutes, sum }) => ({ who, minutes, sum })),
    stock: desk.stock.map((s) => stockLine(s, month)), photos,
    asks: asks.filter((a) => !home(a)), held: asks.filter(home),
    kept: desk.purse.filter((l) => l.day.startsWith(month)).length - lines.length,
  };
}
