import type { ShopState } from './types';
import type { GuestId } from './types';

/**
 * Small favours for the neighbours (plan-2.1.md K46): one a day, from someone who has been to the shop, for something
 * there is to do about the town. Agreed to, it waits until it is done, however long that takes; only then does the next
 * person ask. Pure: who asks for what on a day, and whether it is done, told from what the shop remembers already.
 */
export const FAVOUR_TASKS = ['bird', 'fish', 'find', 'drink', 'gomoku', 'photo', 'cat', 'lantern', 'loan'] as const;
export type FavourTask = (typeof FAVOUR_TASKS)[number];
export const FAVOURS = [
  { id: 'baker_drink', who: 'baker', task: 'drink' }, { id: 'baker_cat', who: 'baker', task: 'cat' },
  { id: 'postman_find', who: 'postman', task: 'find' }, { id: 'postman_photo', who: 'postman', task: 'photo' },
  { id: 'mechanic_fish', who: 'mechanic', task: 'fish' }, { id: 'mechanic_gomoku', who: 'mechanic', task: 'gomoku' },
  { id: 'granny_bird', who: 'granny', task: 'bird' }, { id: 'granny_lantern', who: 'granny', task: 'lantern' },
  { id: 'student_photo', who: 'student', task: 'photo' }, { id: 'student_loan', who: 'student', task: 'loan' },
  { id: 'cook_fish', who: 'cook', task: 'fish' }, { id: 'cook_find', who: 'cook', task: 'find' },
  { id: 'florist_bird', who: 'florist', task: 'bird' }, { id: 'florist_cat', who: 'florist', task: 'cat' },
  { id: 'bookseller_loan', who: 'bookseller', task: 'loan' }, { id: 'bookseller_gomoku', who: 'bookseller', task: 'gomoku' },
  { id: 'pupil_bird', who: 'pupil', task: 'bird' }, { id: 'pupil_lantern', who: 'pupil', task: 'lantern' },
  { id: 'mum_photo', who: 'mum', task: 'photo' }, { id: 'mum_drink', who: 'mum', task: 'drink' },
  // Those who had not asked for anything yet (plan-2.1.md K308).
  { id: 'lodger_cat', who: 'lodger', task: 'cat' }, { id: 'lodger_fish', who: 'lodger', task: 'fish' }, { id: 'lodger_loan', who: 'lodger', task: 'loan' },
  { id: 'organizer_photo', who: 'organizer', task: 'photo' }, { id: 'organizer_lantern', who: 'organizer', task: 'lantern' }, { id: 'organizer_find', who: 'organizer', task: 'find' },
  { id: 'bookkeeper_drink', who: 'bookkeeper', task: 'drink' }, { id: 'bookkeeper_gomoku', who: 'bookkeeper', task: 'gomoku' }, { id: 'bookkeeper_bird', who: 'bookkeeper', task: 'bird' },
  { id: 'dad_find', who: 'dad', task: 'find' }, { id: 'dad_photo', who: 'dad', task: 'photo' }, { id: 'dad_bird', who: 'dad', task: 'bird' },
  { id: 'editor_loan', who: 'editor', task: 'loan' }, { id: 'editor_drink', who: 'editor', task: 'drink' }, { id: 'editor_lantern', who: 'editor', task: 'lantern' },
] as const satisfies readonly { id: string; who: GuestId; task: FavourTask }[];
export type Favour = (typeof FAVOURS)[number];
export type FavourId = Favour['id'];
/** `now` was agreed to on `day`, when what counts stood at `base`; `done` are those seen to, the oldest first. */
export type Favours = { now?: { id: FavourId; day: string; base: number }; done: { id: FavourId; day: string }[] };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const KEPT = 400;
export const favourOf = (id: unknown): Favour | undefined => FAVOURS.find((f) => f.id === id);
export function readFavours(raw: unknown): Favours {
  const f = (raw && typeof raw === 'object' ? raw : {}) as Partial<Favours>;
  const done = (Array.isArray(f.done) ? f.done : []).filter((d) => favourOf(d?.id) && DAY.test(d.day)).map(({ id, day }) => ({ id, day })).slice(-KEPT);
  const now = f.now && favourOf(f.now.id) && DAY.test(f.now.day) && Number.isInteger(f.now.base) ? { id: f.now.id, day: f.now.day, base: f.now.base } : undefined;
  return { done, ...(now ? { now } : {}) };
}

type Town = Pick<ShopState, 'town' | 'met'>;
const sum = (list: readonly { n: number }[] | undefined) => (list ?? []).reduce((n, x) => n + x.n, 0);
/** How often a thing has been done so far, as the shop has it. */
export function countOf(task: FavourTask, { town: t }: Pick<Town, 'town'>): number {
  switch (task) {
    case 'bird': return sum(t?.birds);
    case 'fish': return sum(t?.fish);
    case 'find': return sum(t?.finds);
    case 'drink': return sum(t?.bar?.made);
    case 'gomoku': return t?.gomoku?.played.length ?? 0;
    case 'photo': return t?.album?.filter((p) => p.part === 'mine').length ?? 0;
    case 'cat': return t?.cat?.fond ?? 0;
    case 'lantern': return t?.lanterns?.length ?? 0;
    case 'loan': return t?.loans?.length ?? 0;
  }
}

const roll = (day: string) => [...day].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
/** Who asks today, and for what: null once one has been seen to today, or while nobody has come by yet. `other` asks the next instead. */
export function favourToday(state: Town, today: string, other = 0): Favour | null {
  const f = readFavours(state.town?.favours);
  if (f.now) return favourOf(f.now.id)!;
  if (f.done.some((d) => d.day === today)) return null;
  const met = new Set(state.met?.map((m) => m.id));
  // Not what was asked these last few times.
  const lately = new Set(f.done.slice(-5).map((d) => d.id));
  const can = FAVOURS.filter((x) => met.has(x.who) && !lately.has(x.id));
  return can.length ? can[(roll(today) + other * 7) % can.length] : null;
}
export const favourDone = (state: Town): boolean => {
  const now = readFavours(state.town?.favours).now;
  return !!now && countOf(favourOf(now.id)!.task, state) > now.base;
};
/** How many favours someone has had of you. */
export const favoursFor = (f: Favours, who: GuestId) => f.done.filter((d) => favourOf(d.id)!.who === who).length;
