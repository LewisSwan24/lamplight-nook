/** The user's own reading (plan-2.1.md K117): books wanted, being read and read, under `desk.reading`. Pure. */
export const READING_STATES = ['now', 'want', 'done'] as const;
export type ReadingState = (typeof READING_STATES)[number];
export type Reading = {
  /** r<time> */ id: string; title: string; by?: string; state: ReadingState;
  /** Where the bookmark is, and how many pages there are. */ page?: number; pages?: number;
  /** The book itself, when it is a file on this computer (plan-2.1.md K386, K394), and where one is in it; `far` in hundredths. */ file?: { path: string; chapter: number; line: number; far: number };
  /** One to five, once read. */ stars?: number; words?: string;
  /** The day it was put on the list, begun, and read to the end. */ added: string; begun?: string; done?: string;
};
export const READING_MAX = 1000;
export const READING_CHARS = 100;
export const READING_WORDS = 600;
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const text = (v: unknown, max: number) => (typeof v === 'string' ? [...v.trim()].slice(0, max).join('') : '');
const count = (v: unknown, most: number) => (Number.isInteger(v) && (v as number) > 0 && (v as number) <= most ? (v as number) : undefined);

export function readBook(v: unknown): Reading | null {
  const b = (v && typeof v === 'object' ? v : {}) as Partial<Reading>;
  const title = text(b.title, READING_CHARS);
  const state = READING_STATES.find((s) => s === b.state);
  if (!title || !state || !dayOk(b.added) || typeof b.id !== 'string' || !/^r\d{1,16}$/.test(b.id)) return null;
  const pages = count(b.pages, 100_000);
  const page = count(b.page, pages ?? 100_000);
  const f = b.file && typeof b.file.path === 'string' && /\.(epub|txt)$/i.test(b.file.path) ? { path: b.file.path, chapter: count(b.file.chapter, 100_000) ?? 0, line: count(b.file.line, 1_000_000) ?? 0, far: count(b.file.far, 100) ?? 0 } : undefined;
  const [by, words, stars] = [text(b.by, READING_CHARS), text(b.words, READING_WORDS), count(b.stars, 5)];
  return { id: b.id, title, state, added: b.added, ...(by ? { by } : {}), ...(pages ? { pages } : {}), ...(f ? { file: f } : {}), ...(page ? { page } : {}), ...(stars ? { stars } : {}), ...(words ? { words } : {}), ...(dayOk(b.begun) ? { begun: b.begun } : {}), ...(dayOk(b.done) ? { done: b.done } : {}) };
}
export const readReading = (v: unknown): Reading[] => (Array.isArray(v) ? v : []).flatMap((x) => readBook(x) ?? []).slice(0, READING_MAX);

/** A file brought in: given to the book of that name when it is on the list already, else a new one, being read. */
export function withFile(all: readonly Reading[], id: string, from: { path: string; title: string; by?: string }, today: string): Reading[] | null {
  const plain = (s: string) => s.toLowerCase().replace(/[\s\u300A\u300B\u3000]/g, '');
  const had = all.find((b) => b.file?.path === from.path) ?? all.find((b) => !b.file && plain(b.title) === plain(from.title));
  if (had) { const next = changedBook({ ...had, file: had.file ?? { path: from.path, chapter: 0, line: 0, far: 0 } }, had.state === 'want' ? { state: 'now' } : {}, today); return next && all.map((b) => (b === had ? next : b)); }
  const bare = readBook({ id, title: from.title, by: from.by, state: 'now', begun: today, added: today, file: { path: from.path, chapter: 0, line: 0, far: 0 } });
  return bare && all.length < READING_MAX ? [...all, bare] : null;
}
/** The bookmark moved in a book that is a file; read to the end, it is read. */
export const placeIn = (b: Reading, at: { chapter: number; line: number; far: number }, today: string): Reading | null => (b.file ? changedBook({ ...b, file: { ...b.file, ...at } }, at.far >= 100 && b.state === 'now' ? { state: 'done' } : {}, today) : null);

export type ReadingPatch = Partial<Pick<Reading, 'title' | 'by' | 'state' | 'page' | 'pages' | 'stars' | 'words'>>;
/** A book with something about it changed on `today`: begun and finished days follow the state, and the last page finishes it. */
export function changedBook(b: Reading, patch: ReadingPatch, today: string): Reading | null {
  const next = { ...b, ...patch };
  if (patch.page && next.pages && patch.page >= next.pages && b.state === 'now') next.state = 'done';
  if (next.state !== 'want' && !next.begun) next.begun = today;
  if (next.state === 'done') next.done ??= today;
  else delete next.done;
  if (next.state === 'done' && next.pages) next.page = next.pages;
  return readBook(next);
}
/** The latest first within a shelf: by the day read, begun or added. */
export const onShelf = (all: readonly Reading[], state: ReadingState): Reading[] => {
  const key = (b: Reading) => (state === 'done' ? b.done : state === 'now' ? b.begun : b.added) ?? '';
  return all.filter((b) => b.state === state).sort((a, b) => (key(a) === key(b) ? 0 : key(a) < key(b) ? 1 : -1));
};
