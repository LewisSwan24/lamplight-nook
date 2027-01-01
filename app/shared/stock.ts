import { itemsIn, type Booking, type Item, toMake } from './bookings';
import { amountIn } from './recipes';

/** What there is in the cupboard or behind the counter, and when it is time to get more. Under `desk.stock`. Pure. */
export type Move = { day: string; /** Less than nothing for what went out. */ by: number };
export type Stock = {
  /** k<time> */ id: string; name: string; n: number; unit: string; /** Told once there is no more than this. */ least?: number; /** How many are bought at a time. */ pack?: number;
  /** What came and went lately, for how fast it goes. */ moves: Move[];
};
export const [STOCK_MOST, STOCK_CHARS, MOVES_MOST, COUNT_MOST] = [400, 40, 120, 1e7];
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const round = (n: number) => Math.round(n * 100) / 100;
const count = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= COUNT_MOST;
export function readStock(v: unknown): Omit<Stock, 'id'> | null {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<Stock>;
  const name = words(s.name, STOCK_CHARS);
  if (!name || !count(s.n)) return null;
  const moves = (Array.isArray(s.moves) ? s.moves : []).filter((m) => dayOk(m?.day) && typeof m.by === 'number' && Number.isFinite(m.by) && m.by !== 0).map((m) => ({ day: m.day, by: round(m.by) })).slice(-MOVES_MOST);
  return { name, n: round(s.n), unit: words(s.unit, 8), ...(count(s.least) ? { least: round(s.least) } : {}), ...(count(s.pack) && s.pack > 0 ? { pack: round(s.pack) } : {}), moves };
}
export const readStocks = (v: unknown): Stock[] => (Array.isArray(v) ? v : []).flatMap((x): Stock[] => { const s = readStock(x); return s && /^k\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...s }] : []; }).slice(0, STOCK_MOST);

/** The same day's comings and goings the same way are one line. It never goes below nothing. */
export function moved(s: Stock, by: number, day: string): Stock {
  const n = Math.min(COUNT_MOST, Math.max(0, round(s.n + by)));
  const real = round(n - s.n);
  if (!real) return s;
  const last = s.moves.at(-1);
  const moves = last?.day === day && Math.sign(last.by) === Math.sign(real) ? [...s.moves.slice(0, -1), { day, by: round(last.by + real) }] : [...s.moves, { day, by: real }];
  return { ...s, n, moves: moves.slice(-MOVES_MOST) };
}
export const isLow = (s: Pick<Stock, 'n' | 'least'>): boolean => s.least !== undefined && s.n <= s.least;
const DAY = 86_400_000;
const WINDOW = 56;
/** For how many days it lasts as fast as it went these eight weeks; null while there is less than a week, or fewer than two goings, to tell by. */
export function lastsFor(s: Stock, today: string): number | null {
  const ago = (day: string) => Math.round((Date.parse(today) - Date.parse(day)) / DAY);
  const near = s.moves.filter((m) => ago(m.day) >= 0 && ago(m.day) < WINDOW);
  const out = near.filter((m) => m.by < 0);
  const over = near.length ? ago(near[0].day) : 0;
  const gone = -out.reduce((n, m) => n + m.by, 0);
  return out.length < 2 || over < 7 || !gone ? null : Math.floor(s.n / (gone / over));
}
/** How many to get: by the pack it is bought in, or else up to twice what it is told at, one at the least. */
export function toGet(s: Stock): number {
  const short = Math.max(1, (s.least ?? 0) * 2 - s.n);
  return s.pack ? round(Math.ceil(short / s.pack) * s.pack) : Math.ceil(short);
}
const same = (name: string) => name.trim().toLowerCase().replace(/(?<=[a-z]{2}(?<!s))s$/, '');
/** The stock an ordered thing is taken from: the same name, and the same unit where both have one. */
export const stockFor = (all: readonly Stock[], it: Pick<Item, 'name' | 'unit'>): Stock | undefined => all.find((s) => same(s.name) === same(it.name) && (!s.unit || !it.unit || same(s.unit) === same(it.unit)));
/** What there is not enough of for everything that is booked; things not kept in stock are made, not counted. */
export const shortFor = (all: readonly Stock[], open: readonly Booking[]): { name: string; unit: string; short: number }[] => toMake(open).flatMap((it) => {
  const s = stockFor(all, it);
  return s && s.n < it.n ? [{ name: s.name, unit: s.unit || it.unit, short: round(it.n - s.n) }] : [];
});
/** What leaves with one booking. */
export const goesWith = (all: readonly Stock[], what: string): { id: string; by: number }[] => itemsIn(what).flatMap((it) => { const s = stockFor(all, it); return s ? [{ id: s.id, by: -it.n }] : []; });

const LEAST = /[,，;；(（]?\s*(?:少于|低于|不到|剩下?|到了?|below|under|least|at)\s*(\d+(?:\.\d+)?)\s*[^\d\s,，;；)）]{0,4}\s*(?:就|时|的时候)?\s*(?:提醒|说一声|补货?|remind(?: me)?|tell me)?[)）]?\s*$/i;
/** "包装盒 40 个 少于 10 提醒", or a row out of a table: name, how many, told at. */
export function stockIn(line: string): Omit<Stock, 'id'> | null {
  const cells = line.normalize('NFKC').split(/\t|\s*[,;|]\s*/).map((c) => c.trim()).filter(Boolean);
  const figure = (c?: string) => (c && /^\d+(?:\.\d+)?$/.test(c) ? Number(c) : undefined);
  if (cells.length > 1 && figure(cells[1]) !== undefined) {
    const unit = cells[2] && figure(cells[2]) === undefined ? cells[2] : '';
    return readStock({ name: cells[0], n: figure(cells[1]), unit, least: figure(cells[unit ? 3 : 2]), moves: [] });
  }
  const plain = line.normalize('NFKC').replace(/\s+/g, ' ').trim();
  const least = LEAST.exec(plain);
  const { name, much } = amountIn(least ? plain.slice(0, least.index).trim() : plain);
  const m = /^(\d+(?:\.\d+)?)\s*(.*)$/.exec(much);
  return m ? readStock({ name, n: Number(m[1]), unit: m[2], ...(least ? { least: Number(least[1]) } : {}), moves: [] }) : null;
}
