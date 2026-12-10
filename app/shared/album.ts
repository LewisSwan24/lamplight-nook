import type { ChronicleEntry, ChroniclePart } from './chronicle';

/**
 * The album in the town's record (plan-2.0.md J23). The day a chapter of the year is told, a festival comes or something
 * new grows, the record owes a small picture of the street; it is taken the next time you are out there, if that is
 * within a few days, and kept as a file beside the save. One picture a thing. Pure: what is owed, what is kept, and the
 * file each is in; main/memory.ts writes them, the street takes them, ui/chronicle.ts shows them.
 */
export const ALBUM_PARTS = ['year', 'holidays', 'grown'] as const satisfies readonly ChroniclePart[];
export type AlbumPart = (typeof ALBUM_PARTS)[number];
export type Photo = { day: string; part: AlbumPart; id: string };

/** How many days after it happened a picture can still be taken of it. */
export const ALBUM_RECENT_DAYS = 3;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[A-Za-z0-9_-]+$/;
const sound = (p: unknown): p is Photo => !!p && typeof p === 'object' && DAY.test(String((p as Photo).day))
  && (ALBUM_PARTS as readonly string[]).includes((p as Photo).part) && ID.test(String((p as Photo).id));

export function readAlbum(raw: unknown): Photo[] {
  return Array.isArray(raw) ? raw.filter(sound).map(({ day, part, id }) => ({ day, part, id })) : [];
}

/** The file a picture is kept in, in the album folder beside the save. */
export const photoFile = (p: Photo) => `${p.day}-${p.part}-${p.id}.png`;

/** A picture added to the album, or null if it is not sound or that thing has one. */
export function addPhoto(album: readonly Photo[], p: Photo): Photo[] | null {
  if (!sound(p) || album.some((x) => x.part === p.part && x.id === p.id)) return null;
  return [...album, { day: p.day, part: p.part, id: p.id }];
}

const daysBetween = (a: string, b: string) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;

/** What is owed a picture on `today`: each chapter, festival or thing grown in the last few days with none yet. */
export function photosDue(parts: { id: ChroniclePart; entries: ChronicleEntry[] }[], album: readonly Photo[], today: string): { part: AlbumPart; id: string; date: string }[] {
  return parts.filter((p): p is { id: AlbumPart; entries: ChronicleEntry[] } => (ALBUM_PARTS as readonly string[]).includes(p.id))
    .flatMap((p) => p.entries.filter((e) => e.date !== null && daysBetween(e.date, today) >= 0 && daysBetween(e.date, today) < ALBUM_RECENT_DAYS
      && !album.some((x) => x.part === p.id && x.id === e.id)).map((e) => ({ part: p.id, id: e.id, date: e.date! })));
}
