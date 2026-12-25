import type { ChronicleEntry, ChroniclePart } from './chronicle';

/**
 * The album in the town's record (plan-2.0.md J23). The day a chapter of the year is told, a festival comes or something
 * new grows, the record owes a small picture of the street; it is taken the next time you are out there, if that is
 * within a few days, and kept as a file beside the save. One picture a thing. Pure: what is owed, what is kept, and the
 * file each is in; main/memory.ts writes them, the street takes them, ui/chronicle.ts shows them.
 */
export const ALBUM_PARTS = ['year', 'band', 'path', 'ferry', 'cinema', 'holidays', 'grown'] as const satisfies readonly ChroniclePart[];
/** `mine`: one you took yourself (plan-2.1.md K14), with a word of your own if you like. */
type OwedPart = (typeof ALBUM_PARTS)[number];
export type AlbumPart = OwedPart | 'mine';
export type Photo = { day: string; part: AlbumPart; id: string; words?: string };
export const OWN_WORDS = 40;
/** How many of your own the album holds. */
export const OWN_MAX = 200;

/** How many days after it happened a picture can still be taken of it. */
export const ALBUM_RECENT_DAYS = 3;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[A-Za-z0-9_-]+$/;
const sound = (p: unknown): p is Photo => !!p && typeof p === 'object' && DAY.test(String((p as Photo).day))
  && ([...ALBUM_PARTS, 'mine'] as string[]).includes((p as Photo).part) && ID.test(String((p as Photo).id));

const wordsOf = (v: unknown) => (typeof v === 'string' ? [...v.trim()].slice(0, OWN_WORDS).join('') : '');
const clean = (p: Photo): Photo => ({ day: p.day, part: p.part, id: p.id, ...(p.part === 'mine' && wordsOf(p.words) ? { words: wordsOf(p.words) } : {}) });

export function readAlbum(raw: unknown): Photo[] {
  return Array.isArray(raw) ? raw.filter(sound).map(clean) : [];
}

/** The file a picture is kept in, in the album folder beside the save. */
export const photoFile = (p: Photo) => `${p.day}-${p.part}-${p.id}.png`;

/** A picture added to the album, or null if it is not sound or that thing has one. */
export function addPhoto(album: readonly Photo[], p: Photo): Photo[] | null {
  if (!sound(p) || album.some((x) => x.part === p.part && x.id === p.id)) return null;
  if (p.part === 'mine' && album.filter((x) => x.part === 'mine').length >= OWN_MAX) return null;
  return [...album, clean(p)];
}

/** The album without one of your own; null if there is no such picture. The shop's own stay. */
export const tearOut = (album: readonly Photo[], id: string): Photo[] | null =>
  album.some((p) => p.part === 'mine' && p.id === id) ? album.filter((p) => p.part !== 'mine' || p.id !== id) : null;

const daysBetween = (a: string, b: string) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;

/** What is owed a picture on `today`: each chapter, festival or thing grown in the last few days with none yet. */
export function photosDue(parts: { id: ChroniclePart; entries: ChronicleEntry[] }[], album: readonly Photo[], today: string): { part: OwedPart; id: string; date: string }[] {
  return parts.filter((p): p is { id: OwedPart; entries: ChronicleEntry[] } => (ALBUM_PARTS as readonly string[]).includes(p.id))
    .flatMap((p) => p.entries.filter((e) => e.date !== null && daysBetween(e.date, today) >= 0 && daysBetween(e.date, today) < ALBUM_RECENT_DAYS
      && !album.some((x) => x.part === p.id && x.id === e.id)).map((e) => ({ part: p.id, id: e.id, date: e.date! })));
}
