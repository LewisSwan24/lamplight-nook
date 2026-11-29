import { CLUB_DAY } from '../../shared/clubnights';
import type { GuestId } from '../../shared/types';

/**
 * The bookshop's book club (plan-2.0.md J39). Once a book club guide has been made, every Friday from six to eight by
 * the shop's clock three neighbours come in one by one and sit at the ends of the reading table. Uncle Page opens with
 * the guide's book, then they take turns, a line each, three lines apiece and round again; a minute before eight he
 * says good night and they go one by one. Pure and set by the clock: main.ts keeps the scene in step with it.
 */

/** The day of the week (shared/clubnights.ts) and the hours it runs between. */
export { CLUB_DAY };
export const CLUB_FROM = 18;
export const CLUB_TO = 20;
/** One comes in every ARRIVE_MS; Uncle Page's opening; one line every TURN_MS; how long good night takes before they go. */
export const ARRIVE_MS = 8_000;
export const OPEN_MS = 10_000;
export const TURN_MS = 20_000;
export const CLOSE_MS = 30_000;
export const LEAVE_MS = 8_000;
/** Lines each reader has for the evening, and how many there are to pick from (`ui.club.remarks`). */
export const REMARKS_EACH = 3;
export const REMARK_POOL = 12;
/** How many come. */
export const CLUB_SIZE = 3;

/** The neighbours who like a book. */
export const CLUB_READERS: GuestId[] = ['granny', 'student', 'editor', 'bookkeeper', 'lodger', 'mum', 'pupil', 'dad'];

/**
 * Four stools at the ends of the reading table (x 122 to 180, front at y 102), each facing it: two at each end, the
 * back one close in by the table top and the front one a step further out, so the two do not hide each other.
 */
export const CLUB_SEATS: { x: number; y: number; facing: 'left' | 'right' }[] = [
  { x: 114, y: 88, facing: 'right' },
  { x: 188, y: 88, facing: 'left' },
  { x: 109, y: 107, facing: 'right' },
  { x: 193, y: 107, facing: 'left' },
];

/** Where each of the three sits, in the order they come in; the last stool stays empty. */
export const SEAT_OF = [0, 1, 2] as const;
/** The empty stool you can sit on (plan-2.0.md J42), and the reader beside it, who asks you about the book. */
export const STOOL_SEAT = 3;
export const ASKER = 1;

/** When the club starts on `now`'s day, or null if it is not a Friday. */
export function clubStart(now: Date): Date | null {
  if (now.getDay() !== CLUB_DAY) return null;
  const s = new Date(now);
  s.setHours(CLUB_FROM, 0, 0, 0);
  return s;
}

export type ClubPhase = 'arrive' | 'open' | 'talk' | 'close' | 'leave';
/**
 * Where the evening is: how many are sitting, and who is talking. `speaker` is a reader's place in clubReaders() while
 * they talk, Uncle Page opening and closing, and nobody while they come and go. `turn` counts the talking turns.
 */
export type ClubBeat = { phase: ClubPhase; seated: number; speaker: number | 'jianbo' | null; remark: number; turn: number };

const LENGTH = (CLUB_TO - CLUB_FROM) * 3_600_000;

/** The club at `now`, or null when it is not meeting. */
export function clubBeat(now: Date): ClubBeat | null {
  const start = clubStart(now);
  if (!start) return null;
  const t = now.getTime() - start.getTime();
  if (t < 0 || t >= LENGTH) return null;
  const talkFrom = CLUB_SIZE * ARRIVE_MS + OPEN_MS;
  const closeFrom = LENGTH - CLOSE_MS - CLUB_SIZE * LEAVE_MS - 6_000;
  const leaveFrom = closeFrom + CLOSE_MS;
  if (t < CLUB_SIZE * ARRIVE_MS) return { phase: 'arrive', seated: Math.floor(t / ARRIVE_MS) + 1, speaker: null, remark: 0, turn: -1 };
  if (t < talkFrom) return { phase: 'open', seated: CLUB_SIZE, speaker: 'jianbo', remark: 0, turn: -1 };
  if (t < closeFrom) {
    const turn = Math.floor((t - talkFrom) / TURN_MS);
    return { phase: 'talk', seated: CLUB_SIZE, speaker: turn % CLUB_SIZE, remark: Math.floor(turn / CLUB_SIZE) % REMARKS_EACH, turn };
  }
  if (t < leaveFrom) return { phase: 'close', seated: CLUB_SIZE, speaker: 'jianbo', remark: 0, turn: -1 };
  const gone = Math.floor((t - leaveFrom) / LEAVE_MS) + 1;
  return { phase: 'leave', seated: Math.max(0, CLUB_SIZE - gone), speaker: null, remark: 0, turn: -1 };
}

/** A number from the evening's date and a slot, the same on every computer. */
function hash(day: string, slot: number): number {
  let h = 2166136261;
  for (const c of `club-${day}-${slot}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}

/** The three who come on `day` (a Friday, YYYY-MM-DD), in the order they come in. */
export function clubReaders(day: string): GuestId[] {
  const left = [...CLUB_READERS];
  return Array.from({ length: CLUB_SIZE }, (_, i) => left.splice(hash(day, i) % left.length, 1)[0]);
}

/** Which of `ui.club.remarks` the reader in place `reader` says as their `k`th line on `day`; nobody shares one. */
export const remarkOf = (day: string, reader: number, k: number): number =>
  (hash(day, 9) + reader * REMARKS_EACH + k) % REMARK_POOL;

/**
 * The book a guide was for, from what was asked: a book in the shop's catalogue (`titles`, id to title) named in it,
 * else whatever is in title marks or quotes, else nothing. An empty template's 《……》 is nothing.
 */
export function clubBook(text: string, titles: Record<string, string>): { book: string | null; title: string | null } {
  const lower = text.toLowerCase();
  const known = Object.entries(titles).sort((a, b) => b[1].length - a[1].length).find(([, t]) => t && lower.includes(t.toLowerCase()));
  if (known) return { book: known[0], title: known[1] };
  const marked = /《([^》]+)》|“([^”]+)”|"([^"]+)"/u.exec(text);
  const title = marked ? (marked[1] ?? marked[2] ?? marked[3]).trim() : '';
  return { book: null, title: title && !/^[.…\s]+$/u.test(title) ? title : null };
}

/**
 * Whether the reader beside the stool asks you now: once each reader has had a turn since the one you sat down in
 * (`sat`, or -1 if Uncle Page was still opening), and only while they are talking.
 */
export const askNow = (sat: number, beat: ClubBeat | null): boolean => beat?.phase === 'talk' && beat.turn >= sat + 1 + CLUB_SIZE;
