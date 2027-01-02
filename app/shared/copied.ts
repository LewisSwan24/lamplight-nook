import { nameOf } from './buying';
import type { Desk, DeskChange } from './desk';
import { DUE_EVERY, readDue } from './dues';
import { fill, locale, strings } from './i18n';
import { newOnes, readHomework } from './homework';
import { readBooking } from './bookings';
import { readMarkBook, withMarks, type MarkBook } from './marks';
import { privateIn } from './private';
import { IN_KINDS, isIn, OUT_KINDS, readLine } from './purse';
import { dayOf, sumIn } from './statement';
import { readStock } from './stock';
import { daysNamed, readFixedTimes, WEEKLY_MOST } from './weekly';
import { timeOk } from './when';

/**
 * What the staff copied off a photo, a message or a file (docs/copied.md): a line for each thing, each for one of the
 * user's own books. Nothing of it is in a book until the user has looked at the line and ticked it. Every line is kept
 * as the words in its boxes, whoever wrote them, so that a line put right by hand is read the same way. Pure.
 */
export const BOOKS = ['purse', 'dues', 'homework', 'notes', 'weekly', 'bookings', 'stock', 'buying', 'recipes', 'people', 'decks', 'marks'] as const;
export type BookId = (typeof BOOKS)[number];
type Box = { key: string; as: 'day' | 'time' | 'sum' | 'number' | 'words' | 'long' | 'pick'; must?: true; most?: number; of?: readonly string[] };
/** The boxes of a line, by its book, in the order they are read. `must`: without it there is no line. */
export const BOXES: Record<BookId, readonly Box[]> = {
  purse: [{ key: 'day', as: 'day', must: true }, { key: 'sum', as: 'sum', must: true }, { key: 'kind', as: 'pick', must: true, of: [...OUT_KINDS, ...IN_KINDS] }, { key: 'what', as: 'words', most: 60 }],
  dues: [{ key: 'what', as: 'words', must: true, most: 60 }, { key: 'day', as: 'day', must: true }, { key: 'sum', as: 'sum' }, { key: 'every', as: 'pick', of: ['', ...DUE_EVERY] }],
  homework: [{ key: 'who', as: 'words', most: 12 }, { key: 'subject', as: 'words', most: 12 }, { key: 'what', as: 'words', must: true, most: 160 }, { key: 'day', as: 'day', must: true }, { key: 'bring', as: 'pick', of: ['', 'yes'] }],
  notes: [{ key: 'what', as: 'words', must: true, most: 200 }, { key: 'day', as: 'day', must: true }, { key: 'at', as: 'time' }],
  weekly: [{ key: 'days', as: 'words', must: true, most: 40 }, { key: 'at', as: 'time', must: true }, { key: 'to', as: 'time', must: true }, { key: 'what', as: 'words', must: true, most: 60 }, { key: 'until', as: 'day' }],
  bookings: [{ key: 'who', as: 'words', must: true, most: 30 }, { key: 'what', as: 'words', must: true, most: 120 }, { key: 'day', as: 'day', must: true }, { key: 'at', as: 'time' }, { key: 'sum', as: 'sum' }, { key: 'paid', as: 'sum' }, { key: 'note', as: 'words', most: 80 }],
  stock: [{ key: 'name', as: 'words', must: true, most: 40 }, { key: 'n', as: 'number', must: true }, { key: 'unit', as: 'words', most: 8 }],
  buying: [{ key: 'what', as: 'words', must: true, most: 60 }],
  recipes: [{ key: 'name', as: 'words', must: true, most: 40 }, { key: 'serves', as: 'number' }, { key: 'need', as: 'long', must: true, most: 2400 }, { key: 'how', as: 'long', most: 4000 }],
  people: [{ key: 'name', as: 'words', must: true, most: 30 }, { key: 'born', as: 'words', most: 10 }, { key: 'note', as: 'words', most: 300 }],
  decks: [{ key: 'deck', as: 'words', must: true, most: 40 }, { key: 'q', as: 'words', must: true, most: 200 }, { key: 'a', as: 'words', must: true, most: 400 }],
  marks: [{ key: 'class', as: 'words', must: true, most: 20 }, { key: 'test', as: 'words', must: true, most: 20 }, { key: 'full', as: 'number', must: true }, { key: 'who', as: 'words', must: true, most: 20 }, { key: 'got', as: 'number' }],
};
export type Copied = { book: BookId; is: Record<string, string>; /** Where on the photo or in the file it stands. */ from?: string; /** What the staff could not read for certain. */ unsure?: string; /** The work, and which of its lines this is: a line in the accounts remembers it. */ at?: string; /** What kind of money it is was not understood. */ strange?: true };
export type CopiedSheet = { rows: Copied[]; /** What belongs in none of the books, or was left alone. */ left: string[]; /** How much of the list was not understood, if any: what is said of the photo is not all there is on it. */ unread?: number };
export const [COPIED_MOST, LEFT_MOST] = [500, 60];

const clip = (v: unknown, n: number, lines = false): string => {
  const said = typeof v === 'number' && Number.isFinite(v) ? String(v) : typeof v === 'string' ? v : '';
  const one = lines ? said.replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ') : said.replace(/\s+/g, ' ');
  return [...one.trim()].slice(0, n).join('');
};
/** The numbers of an identity card, of a bank card and keys do not go into a book, whoever copied them. */
const hushed = (s: string): string => privateIn(s).filter((b) => b.kind === 'id' || b.kind === 'card' || b.kind === 'key').sort((a, b) => b.at - a.at).reduce((t, b) => `${t.slice(0, b.at)}\u2026${t.slice(b.at + b.text.length)}`, s);

const DAY_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** Days of the week, 1 for Monday, as they are written in a box. */
export const daysWritten = (days: readonly number[]): string => days.map((d) => (locale() === 'en' ? DAY_EN[d - 1] : `周${'一二三四五六日'[d - 1]}`)).join(' ');
const money = (s: string): number | null => { const n = s.trim() ? sumIn(s) : null; return n === null ? null : Math.abs(n); };
/** A box as it is shown: a day as a day, a time as five figures, a sum with its cents; what cannot be one is left empty, to be filled in by hand. */
function boxed(b: Box, v: unknown): string {
  if (b.key === 'days' && Array.isArray(v)) return daysWritten([...new Set(v.map(Number).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))].sort());
  if (b.as === 'long' && Array.isArray(v)) return boxed(b, v.filter((x) => typeof x === 'string').join('\n'));
  const s = clip(v, b.most ?? 40, b.as === 'long');
  if (b.as === 'day') return s ? dayOf(s) ?? '' : '';
  if (b.as === 'time') { const t = s.replace(/^(\d):/, '0$1:').slice(0, 5); return timeOk(t) ? t : ''; }
  if (b.as === 'sum') { const n = money(s); return n ? (n / 100).toFixed(2) : ''; }
  if (b.as === 'number') return /^\d+(?:\.\d+)?$/.test(s) ? s : '';
  if (b.as === 'pick') return b.of!.includes(s) ? s : v === true && b.of!.includes('yes') ? 'yes' : b.of![0] === '' ? '' : 'other';
  return hushed(s);
}
const strange = (r: { book?: unknown; kind?: unknown }) => r.book === 'purse' && !(IN_KINDS as readonly unknown[]).includes(r.kind) && !(OUT_KINDS as readonly unknown[]).includes(r.kind);
/** The staff's list, or null when it is none. A line for a book there is not, or with nothing in it, is passed over. */
export function readCopied(json: string): CopiedSheet | null {
  let raw: unknown;
  try { raw = JSON.parse(json.replace(/^\uFEFF/, '').replace(/^\s*```\w*\s*|\s*```\s*$/g, '')); } catch { return null; }
  const { rows, left } = (raw && typeof raw === 'object' ? raw : {}) as { rows?: unknown; left?: unknown };
  if (!Array.isArray(rows)) return null;
  const sheet: CopiedSheet = {
    rows: rows.slice(0, COPIED_MOST).flatMap((r): Copied[] => {
      const book = BOOKS.find((b) => b === r?.book);
      if (!book) return [];
      const is = Object.fromEntries(BOXES[book].map((b) => [b.key, boxed(b, r[b.key])]));
      const [from, unsure] = [hushed(clip(r.from, 60)), hushed(clip(r.unsure, 120))];
      // A kind by itself says nothing.
      return BOXES[book].some((b) => b.as !== 'pick' && is[b.key]) ? [{ book, is, ...(from ? { from } : {}), ...(unsure ? { unsure } : {}), ...(strange(r) ? { strange: true as const } : {}) }] : [];
    }),
    left: (Array.isArray(left) ? left : []).map((l) => hushed(clip(l, 200))).filter(Boolean).slice(0, LEFT_MOST),
  };
  const unread = rows.length - sheet.rows.length + sheet.rows.filter((r) => r.strange).length + (Array.isArray(left) ? left.length : left ? 1 : 0) - sheet.left.length;
  return unread > 0 ? { ...sheet, unread } : sheet;
}

const some = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== null && v !== undefined)) as T;
/** What a line is for its book, or null while something it must have is missing or cannot be right. */
function meant({ book, is, at }: Copied) {
  const sum = (k: string) => money(is[k] ?? '') || undefined;
  const n = (k: string) => (is[k]?.trim() ? Number(is[k]) : undefined);
  switch (book) {
    case 'purse': { const line = readLine({ day: is.day, sum: sum('sum'), kind: is.kind, note: is.what ?? '', from: at }); return line && { book, line }; }
    case 'dues': { const due = readDue(some({ text: is.what, day: is.day, sum: sum('sum'), every: is.every })); return due && { book, due }; }
    case 'homework': { const item = readHomework(some({ who: is.who, subject: is.subject, text: is.what, due: is.day, bring: is.bring === 'yes' ? true : undefined })); return item && { book, item }; }
    case 'notes': { const [text, due] = [clip(is.what, 200), dayOf(is.day ?? '')]; return text && due ? { book, text, due, ...(timeOk(is.at) ? { at: is.at } : {}) } : null; }
    case 'weekly': { const [fixed] = readFixedTimes([some({ days: daysNamed(is.days ?? ''), at: is.at, to: is.to, text: is.what, until: is.until })]); return fixed ? { book, fixed } : null; }
    case 'bookings': { const booking = readBooking(some({ who: is.who, what: is.what, day: is.day, at: is.at, sum: sum('sum'), paid: sum('paid'), note: is.note })); return booking && { book, booking }; }
    case 'stock': { const stock = readStock({ name: is.name, n: n('n'), unit: is.unit }); return stock && { book, stock }; }
    case 'buying': { const text = clip(is.what, 60); return text ? { book, text } : null; }
    case 'recipes': { const need = (is.need ?? '').split('\n').map((l) => clip(l, 60)).filter(Boolean).slice(0, 40); const name = clip(is.name, 40); const serves = n('serves'); return name && need.length ? { book, recipe: { name, need, how: is.how ?? '', ...(serves && Number.isInteger(serves) ? { serves } : {}) } } : null; }
    case 'people': { const name = clip(is.name, 30); const born = /(?:^|\D)(\d{1,2})[-/.月](\d{1,2})日?$/.exec((is.born ?? '').trim()); return name ? { book, name, ...(born ? { born: `${born[1].padStart(2, '0')}-${born[2].padStart(2, '0')}` } : {}), ...(is.note ? { note: is.note } : {}) } : null; }
    case 'decks': { const [deck, q, a] = [clip(is.deck, 40), clip(is.q, 200), clip(is.a, 400)]; return deck && q && a ? { book, deck, q, a } : null; }
    case 'marks': { const [full, got] = [n('full'), n('got')]; const one = readMarkBook({ name: is.class, full, who: [is.who], tests: [{ name: is.test, got: [got ?? null] }] }); return one && { book, one }; }
  }
}
/** Which of the boxes a line still has to have before it can go in. */
export const lacking = (row: Copied): string[] => {
  const empty = BOXES[row.book].filter((b) => b.must && !row.is[b.key]?.trim()).map((b) => b.key);
  return empty.length || meant(row) ? empty : row.book === 'weekly' ? ['days', 'at', 'to'].filter((k) => (k === 'days' ? !daysNamed(row.is.days).length : row.is.at >= row.is.to)) : BOXES[row.book].filter((b) => b.must).map((b) => b.key);
};

/** Whether the book has it already, by what makes two of them the same. */
export function hadAlready(row: Copied, desk: Desk): boolean {
  const m = meant(row);
  const same = (a = '', b = '') => a.trim().toLowerCase() === b.trim().toLowerCase();
  switch (m?.book) {
    case 'purse': return desk.purse.some((l) => l.day === m.line.day && l.sum === m.line.sum && isIn(l.kind) === isIn(m.line.kind));
    case 'dues': return desk.bills.some((d) => same(d.text, m.due.text) && d.day === m.due.day);
    case 'homework': return !newOnes(desk.homework, [m.item]).length;
    case 'notes': return desk.notes.some((x) => x.due === m.due && same(x.text, m.text));
    case 'weekly': return desk.weekly.list.some((f) => f.at === m.fixed.at && f.text === m.fixed.text && m.fixed.days.every((d) => f.days.includes(d)));
    case 'bookings': return desk.bookings.some((b) => b.day === m.booking.day && same(b.who, m.booking.who) && same(b.what, m.booking.what));
    case 'stock': return desk.stock.some((s) => same(s.name, m.stock.name) && s.n === m.stock.n);
    case 'buying': return desk.buying.list.some((t) => !t.got && same(nameOf(t.text), nameOf(m.text)));
    case 'recipes': return desk.recipes.some((r) => same(r.name, m.recipe.name));
    case 'people': return desk.people.some((p) => same(p.name, m.name));
    case 'decks': return desk.decks.some((d) => d.name === m.deck && d.cards.some((c) => c.q === m.q));
    case 'marks': { const [who] = m.one.who; const [t] = m.one.tests; const b = desk.marks.find((x) => x.name === m.one.name); return b?.tests.find((x) => x.name === t.name)?.got[b.who.indexOf(who)] === t.got[0]; }
    default: return false;
  }
}
/** Lines that say the same as one before them: the same receipt photographed twice. */
export const twice = (rows: readonly Copied[]): boolean[] => {
  const seen = new Set<string>();
  return rows.map((r) => { const k = JSON.stringify([r.book, r.is]); const had = seen.has(k); seen.add(k); return had; });
};

/** The changes that put these lines into their books, as few as there can be; null when a line cannot go in as it is. */
export function changesOf(rows: readonly Copied[], desk: Desk): DeskChange[] | null {
  const all = rows.map(meant);
  if (!all.length || all.some((m) => !m)) return null;
  const of = <B extends BookId>(book: B) => all.filter((m): m is Extract<NonNullable<ReturnType<typeof meant>>, { book: B }> => m!.book === book);
  const out: DeskChange[] = [];
  const lines = of('purse').map((m) => m.line);
  if (lines.length) out.push({ do: 'keepLines', lines });
  out.push(...of('dues').map((m): DeskChange => ({ do: 'keepDue', due: m.due })));
  const items = newOnes(desk.homework, of('homework').map((m) => m.item));
  if (items.length) out.push({ do: 'addHomework', items });
  out.push(...of('notes').map(({ book: _, ...m }): DeskChange => ({ do: 'addNote', ...m })));
  const fixed = of('weekly').map((m) => m.fixed);
  if (fixed.length) { if (desk.weekly.list.length + fixed.length > WEEKLY_MOST) return null; out.push({ do: 'setWeekly', list: [...desk.weekly.list, ...fixed] }); }
  out.push(...of('bookings').map((m): DeskChange => ({ do: 'keepBooking', booking: m.booking })));
  out.push(...of('stock').map((m): DeskChange => ({ do: 'keepStock', stock: m.stock })));
  const texts = of('buying').map((m) => m.text);
  if (texts.length) out.push({ do: 'addBuy', texts });
  out.push(...of('recipes').map((m): DeskChange => ({ do: 'keepRecipe', recipe: m.recipe })));
  out.push(...of('people').map(({ book: _, ...m }): DeskChange => ({ do: 'keepPerson', every: 0, ...m })));
  const cards = of('decks');
  for (const name of new Set(cards.map((c) => c.deck))) out.push({ do: 'addDeck', name, text: '', cards: cards.filter((c) => c.deck === name).map(({ q, a }) => ({ q, a })) });
  const marks = of('marks').map((m) => m.one);
  for (const name of new Set(marks.map((b) => b.name))) {
    const mine = marks.filter((b) => b.name === name);
    const had = desk.marks.find((b) => b.name === name);
    const book = mine.reduce<MarkBook>((b, one) => withMarks(b, one), had ?? { ...mine[0], id: '' });
    const { id: _, ...rest } = book;
    out.push({ do: 'keepMarks', book: rest, ...(had ? { id: had.id } : {}) });
  }
  return out;
}

/** The list as a page to read, one table for each book. */
export function copiedPage(title: string, sheet: CopiedSheet): string {
  const C = strings.ui.copied;
  const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' / ');
  const shown = (b: Box, v: string) => (b.as !== 'pick' || !v ? v : pickName(b.key, v));
  const parts = BOOKS.flatMap((book) => {
    const rows = sheet.rows.filter((r) => r.book === book);
    if (!rows.length) return [];
    const boxes = BOXES[book].filter((b) => rows.some((r) => r.is[b.key]));
    const unsure = rows.some((r) => r.unsure);
    const head = [...boxes.map((b) => boxName(book, b.key)), ...(unsure ? [C.unsure] : [])];
    return [`## ${C.books[book]}`, '', `| ${head.join(' | ')} |`, `|${head.map(() => ' --- |').join('')}`, ...rows.map((r) => `| ${[...boxes.map((b) => cell(shown(b, r.is[b.key]))), ...(unsure ? [cell(r.unsure ?? '')] : [])].join(' | ')} |`), ''];
  });
  return [`# ${title}`, '', fill(C.sheet, { n: String(sheet.rows.length) }), '', ...parts, ...(sheet.left.length ? [`## ${C.left}`, '', ...sheet.left.map((l) => `- ${l}`), ''] : [])].join('\n');
}
export const pickName = (key: string, v: string): string => (key === 'kind' ? (strings.ui.purse.kinds as Record<string, string>)[v] : key === 'every' ? (strings.ui.copied.every as Record<string, string>)[v || 'once'] : v ? strings.ui.copied.bring : strings.ui.copied.toDo) ?? v;
/** What stands over a box. */
export const boxName = (book: BookId, key: string): string => { const B = strings.ui.copied.boxes as Record<string, string>; return B[`${book}_${key}`] ?? B[key]; };
