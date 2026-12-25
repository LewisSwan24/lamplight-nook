import type { Desk } from './desk';
import type { ShopState } from './types';

/**
 * The stamp book (plan-2.1.md K37): thirty-two things to do in the shop and about the town, each a stamp once it has been
 * done, and a word on where to go for those that have not. Nothing is kept for it: the stamps are worked out from what the
 * shop remembers already, so what was done before 2.1 counts too. Pure.
 */
export const STAMP_PAGES = {
  shop: ['first', 'ten', 'star', 'again', 'cat', 'pot', 'drink', 'favourite', 'photo', 'growth'],
  river: ['fish', 'find', 'giveback', 'bird', 'lantern', 'concert', 'stars'],
  street: ['neighbour', 'bouquet', 'gift', 'pressed', 'loan', 'club', 'map', 'gomoku', 'market', 'letter'],
  desk: ['slip', 'note', 'focus', 'frame', 'words'],
} as const;
export type StampPage = keyof typeof STAMP_PAGES;
export type StampId = (typeof STAMP_PAGES)[StampPage][number];

export function stamped(s: Pick<ShopState, 'done' | 'grown' | 'works' | 'town'>, desk: Desk): Set<StampId> {
  const t = s.town;
  const some = (list: { length: number } | undefined) => (list?.length ?? 0) > 0;
  const got: Record<StampId, boolean> = {
    first: s.done >= 1, ten: s.done >= 10, star: s.works.some((w) => w.star), again: s.works.some((w) => w.rounds > 1),
    cat: some(t?.cat?.gifts), pot: some(t?.pots?.grown), drink: some(t?.bar?.made), favourite: some(t?.bar?.best), photo: !!t?.album?.some((p) => p.part === 'mine'), growth: some(s.grown),
    fish: some(t?.fish), find: some(t?.finds), giveback: !!t?.finds?.some((f) => f.back), bird: some(t?.birds), lantern: some(t?.lanterns), concert: some(t?.concerts), stars: some(t?.stars),
    neighbour: Object.values(t?.stories ?? {}).some(some), bouquet: !!t?.bouquet, gift: some(t?.gifts), pressed: some(t?.pressed), loan: some(t?.loans), club: some(t?.clubNights),
    map: !!t?.oldmap?.done, gomoku: some(t?.gomoku?.played), market: some(t?.market), letter: some(t?.letters),
    slip: some(desk.slips), note: desk.notes.some((n) => n.done), focus: some(desk.focus), frame: some(desk.framed), words: some(desk.weeks) || Object.keys(desk.days).length > 0,
  };
  return new Set((Object.keys(got) as StampId[]).filter((id) => got[id]));
}
