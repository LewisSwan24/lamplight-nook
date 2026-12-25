import { SHOPS, type Shop } from './dispatch';
import { WORK_ICONS, type WorkIcon } from './growth';
import { locale } from './i18n';
import { monthWords } from './localday';

type Shelved = { title: string; date: string; icon: WorkIcon; want?: string; shop: Shop; star?: boolean; tags?: string[]; note?: string; rounds?: number; away?: boolean };
/** Words, a kind and a shop (plan-1.8 H7), a star and a tag (plan-2.1.md K1), all at once; null is any. */
export type ShelfFilter = { query: string; kind: WorkIcon | null; shop?: Shop | null; star?: boolean; tag?: string | null; /** Only what was put away (plan-2.1.md K43); otherwise it is left out. */ away?: boolean };

/** A way of looking at the shelf, kept under a name (plan-2.1.md K118): what is asked for, and the order. */
export type ShelfView = { /** w<time> */ id: string; name: string; filter: Required<ShelfFilter>; order: ShelfOrder };
export const VIEWS_MAX = 12;
export const VIEW_CHARS = 16;
export function readView(v: unknown): Omit<ShelfView, 'id'> | null {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<ShelfView>;
  const f = (o.filter && typeof o.filter === 'object' ? o.filter : {}) as Partial<ShelfFilter>;
  const word = (x: unknown, max: number) => (typeof x === 'string' ? [...x.trim()].slice(0, max).join('') : '');
  const name = word(o.name, VIEW_CHARS);
  // A kind or a shop there is no work of just finds nothing, so any short word will do.
  return name ? { name, order: SHELF_ORDERS.find((s) => s === o.order) ?? 'new', filter: { query: word(f.query, 100), kind: (word(f.kind, 30) || null) as WorkIcon | null, shop: (word(f.shop, 30) || null) as Shop | null, star: f.star === true, tag: word(f.tag, 40) || null, away: f.away === true } } : null;
}
export const readViews = (v: unknown): ShelfView[] => (Array.isArray(v) ? v : []).flatMap((x) => { const w = readView(x); return w && /^w\d{1,16}$/.test(x.id) ? [{ id: x.id as string, ...w }] : []; }).slice(0, VIEWS_MAX);

/** The orders the shelf can be read in: latest first, oldest first, by name, or the most changed first. */
export const SHELF_ORDERS = ['new', 'old', 'name', 'rounds'] as const;
export type ShelfOrder = (typeof SHELF_ORDERS)[number];

/** Works in an order; they come latest first, and ties stay so. */
export function inOrder<T extends Shelved>(works: T[], order: ShelfOrder): T[] {
  if (order === 'old') return [...works].reverse();
  if (order === 'name') return [...works].sort((a, b) => a.title.localeCompare(b.title, locale(), { numeric: true }));
  if (order === 'rounds') return [...works].sort((a, b) => (b.rounds ?? 0) - (a.rounds ?? 0));
  return works;
}

const plain = (text: string) => text.normalize('NFKC').toLowerCase();

/** One month at a time would be slow to ask for on every key pressed. */
const monthsSaid = new Map<string, string[]>();
function saidMonth(month: string): string[] {
  const key = `${locale()} ${month}`;
  if (!monthsSaid.has(key)) monthsSaid.set(key, monthWords(month, locale()).map(plain));
  return monthsSaid.get(key) as string[];
}

/** What someone remembers about a work: words from its name or from what they asked for, the month, or the kind of thing it was. */
export function filterWorks<T extends Shelved>(works: T[], { query, kind, shop, star, tag, away }: ShelfFilter): T[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return works.filter((w) => {
    if (kind && w.icon !== kind) return false;
    if (shop && w.shop !== shop) return false;
    if (!!w.away !== !!away) return false;
    if (star && !w.star) return false;
    if (tag && !w.tags?.some((t) => t.toLowerCase() === tag.toLowerCase())) return false;
    const text = plain(`${w.title} ${w.want ?? ''} ${w.date} ${(w.tags ?? []).join(' ')} ${w.note ?? ''}`);
    // From the start of the word only: 2月 is not 12月.
    const month = saidMonth(w.date.slice(0, 7));
    return words.every((word) => text.includes(word) || month.some((m) => m.startsWith(word)));
  });
}

export function kindsOf(works: Shelved[]): { kind: WorkIcon; n: number }[] {
  return WORK_ICONS.map((kind) => ({ kind, n: works.filter((w) => w.icon === kind).length })).filter((k) => k.n > 0);
}

/** The shops that made something on the shelf, in the street's order, home first. */
export function shopsOf(works: Shelved[]): { shop: Shop; n: number }[] {
  return SHOPS.map((shop) => ({ shop, n: works.filter((w) => w.shop === shop).length })).filter((s) => s.n > 0);
}

/** Works under their months, in the order given. */
export function byMonth<T extends Shelved>(works: T[]): { month: string; works: T[] }[] {
  const groups: { month: string; works: T[] }[] = [];
  for (const w of works) {
    const month = w.date.slice(0, 7);
    if (groups.at(-1)?.month === month) groups.at(-1)?.works.push(w);
    else groups.push({ month, works: [w] });
  }
  return groups;
}
