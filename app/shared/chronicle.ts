import { readAlbum } from './album';
import { readGuestbook } from './guestbook';
import { yearDone } from './review';
import { FISH_IDS } from './fishing';
import { FLOWER_IDS } from './flowers';
import { GROWTH } from './growth';
import { HOLIDAYS, type Holiday } from './holidays';
import { BAND_TELLERS, CINEMA_TELLERS, FERRY_TELLERS, LAMP_TELLERS, YEAR_TELLERS } from './mainstory';
import { readConcerts } from './bandstand';
import { FIND_IDS, readFound } from './finds';
import { BIRD_IDS, readBirds } from './birds';
import { DRINK_IDS, readBar } from './drinks';
import type { SceneId } from './scenes';
import { CONSTELLATION_IDS, readStars } from './stars';
import { STAFF_CHAPTERS, STAFF_TELLERS } from './staffstories';
import { CHAPTERS, TELLERS } from './stories';
import { STREET_GROWTH } from './towngrow';
import type { ShopDays } from './types';

/**
 * The town's record (plan-2.0.md J8): a book on the home shop's shelf with everything the shop has seen, each with the
 * day it came. What has not come yet is still there, as a blank. Pure: the parts and their entries, from the shop's
 * days and the postcards received; the book (ui/chronicle.ts) gives them their words.
 */
export const CHRONICLE_PARTS = ['year', 'band', 'path', 'ferry', 'cinema', 'stories', 'staff', 'grown', 'holidays', 'postcards', 'fish', 'finds', 'birds', 'drinks', 'pressed', 'club', 'stars', 'guestbook', 'album', 'concerts', 'review'] as const;
export type ChroniclePart = (typeof CHRONICLE_PARTS)[number];

/** One thing in the record: whose chapter and which, or what it is; the day it came, or null for a blank. */
export type ChronicleEntry = { id: string; date: string | null; who?: string; n?: number; home?: SceneId; holiday?: Holiday; /** Your own words under a picture you took (K14). */ words?: string };
export type ChronicleInput = { shop: ShopDays; postcards: { name: string; home: SceneId; date: string | null }[] };

export function chronicle({ shop, postcards }: ChronicleInput): { id: ChroniclePart; entries: ChronicleEntry[] }[] {
  const town = shop.town;
  const chapters = (who: string, count: number, days: string[] = []): ChronicleEntry[] =>
    Array.from({ length: count }, (_, i) => ({ id: `${who}-${i + 1}`, who, n: i + 1, date: days[i] ?? null }));
  const parts: Record<ChroniclePart, ChronicleEntry[]> = {
    year: YEAR_TELLERS.map((who, i) => ({ id: `year-${i + 1}`, who, n: i + 1, date: town?.year?.[i]?.day ?? null })),
    // The second year (plan-2.1.md K6): a page of its own once the first is told.
    band: BAND_TELLERS.map((who, i) => ({ id: `band-${i + 1}`, who, n: i + 1, date: town?.band?.[i]?.day ?? null })),
    // And the third (K243), once the second is.
    path: LAMP_TELLERS.map((who, i) => ({ id: `path-${i + 1}`, who, n: i + 1, date: town?.path?.[i]?.day ?? null })),
    // And the fourth (K284), once the third is.
    ferry: FERRY_TELLERS.map((who, i) => ({ id: `ferry-${i + 1}`, who, n: i + 1, date: town?.ferry?.[i]?.day ?? null })),
    // And the fifth (K376), once the fourth is.
    cinema: CINEMA_TELLERS.map((who, i) => ({ id: `cinema-${i + 1}`, who, n: i + 1, date: town?.cinema?.[i]?.day ?? null })),
    // What was picked up off the bank (K8): the first day of each kind, how many since, and whether it went back.
    finds: FIND_IDS.map((id) => { const f = readFound(town?.finds).find((x) => x.id === id); return { id, date: f?.date ?? null, n: f?.n, ...(f?.back ? { who: 'back' } : {}) }; }),
    // The drinks with a name that were mixed here (K21): the first day of each, and how many cups.
    drinks: DRINK_IDS.map((id) => { const d = readBar(town?.bar).made.find((x) => x.id === id); return { id, date: d?.date ?? null, n: d?.n }; }),
    // The birds told apart (K9): the first day of each, and how often seen.
    birds: BIRD_IDS.map((id) => { const b = readBirds(town?.birds).find((x) => x.id === id); return { id, date: b?.date ?? null, n: b?.n }; }),
    // The concerts by the river sat through, newest first: what was being played, as `who`.
    concerts: readConcerts(town?.concerts).reverse().map((c, i) => ({ id: `concert-${i + 1}`, date: c.day, who: c.tune })),
    stories: TELLERS.flatMap((t) => chapters(t, CHAPTERS[t].length, town?.stories[t])),
    staff: STAFF_TELLERS.flatMap((t) => chapters(t, STAFF_CHAPTERS[t].length, town?.staff?.[t])),
    grown: [
      ...GROWTH.map((g) => ({ id: g.id, date: shop.grown.find((x) => x.id === g.id)?.date ?? null })),
      ...STREET_GROWTH.map((g) => ({ id: `street-${g.id}`, date: town?.street.find((x) => x.id === g.id)?.date ?? null })),
    ],
    holidays: HOLIDAYS.map((h) => ({ id: h, date: town?.holidays?.find((x) => x.id === h)?.date ?? null })),
    postcards: postcards.map((p, i) => ({ id: `postcard-${i + 1}`, who: p.name, home: p.home, date: p.date })),
    // The fish caught off the dock (plan-2.0.md J31): the first day of each kind, and how many since.
    fish: FISH_IDS.map((id) => { const c = town?.fish?.find((x) => x.id === id); return { id, date: c?.date ?? null, n: c?.n }; }),
    // The flowers pressed (plan-2.0.md J40): the first day of each kind, and how many times.
    // The book club evenings sat in on (J42), only those there were.
    club: (town?.clubNights ?? []).map((n, i) => ({ id: `club-${i + 1}`, date: n.day, who: n.book ?? undefined })),
    // The lines in the guestbook on the counter (plan-2.0.md J47), newest first: who wrote which.
    guestbook: readGuestbook(town?.guestbook).map((e, i) => ({ id: `guestbook-${i + 1}`, date: e.day, who: e.who, n: e.n, ...(e.holiday ? { holiday: e.holiday } : {}) })).reverse(),
    // The pictures of the street (plan-2.0.md J23), newest first: what each is of, as `who`.
    album: readAlbum(town?.album).reverse().map((p) => ({ id: p.id, date: p.day, who: p.part, ...(p.words ? { words: p.words } : {}) })),
    // The year's review (plan-2.0.md J24), once the year's story is told: one entry, the day it ended.
    review: town?.year && yearDone(town.year) ? [{ id: 'review', date: town.year[YEAR_TELLERS.length - 1].day }] : [],
    // The constellations found through the belfry's telescope (plan-2.0.md J46): the first night of each.
    stars: CONSTELLATION_IDS.map((id) => ({ id, date: readStars(town?.stars).find((c) => c.id === id)?.date ?? null })),
    pressed: FLOWER_IDS.map((id) => { const p = town?.pressed?.find((x) => x.id === id); return { id, date: p?.date ?? null, n: p?.n }; }),
  };
  // What the second year brings has no page until there is a second year.
  const second = Boolean(town?.year && yearDone(town.year));
  const open = Boolean(town?.band && town.band.length >= BAND_TELLERS.length);
  const lit = (town?.path?.length ?? 0) >= LAMP_TELLERS.length;
  return CHRONICLE_PARTS.filter((id) => (id === 'band' ? second : id === 'ferry' ? lit : id === 'cinema' ? (town?.ferry?.length ?? 0) >= FERRY_TELLERS.length : id === 'concerts' || id === 'path' ? open : true)).map((id) => ({ id, entries: parts[id] }));
}
