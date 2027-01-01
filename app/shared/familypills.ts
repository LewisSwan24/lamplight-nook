import type { DeskChange } from './desk';
import { ofDay, type Pill } from './pills';

/** One person's medicines of today, as that person's own phone has them (D39). `day` goes back with every tap, so that a page left open overnight cannot tick off the wrong day. */
export type FamilyPills = { day: string; list: { id: string; at: string; name: string; dose?: string; /** When it was taken; without it, it has not been ticked. */ when?: string }[] };
export type PillTap = { pill: string; at: string; day: string; done: boolean };
const of = (all: readonly Pill[], who: string) => all.filter((p) => (p.who ?? '') === who);
/** Everybody who has something written down; '' for the owner. Pure, like the rest. */
export const pillOwners = (all: readonly Pill[]): string[] => [...new Set(all.map((p) => p.who ?? ''))];
export const pillsFor = (all: readonly Pill[], who: string, today: string): FamilyPills => ({ day: today, list: ofDay(of(all, who), today).map(({ pill, at, when }) => ({ id: pill.id, at, name: pill.name, ...(pill.dose ? { dose: pill.dose } : {}), ...(when ? { when } : {}) })) });
/** What a tap does; null for another day, somebody else's medicine, or an hour that is not on the list. */
export function pillTap(all: readonly Pill[], who: string, tap: PillTap, today: string, clock: string): DeskChange | null {
  const there = tap.day === today && pillsFor(all, who, today).list.find((x) => x.id === tap.pill && x.at === tap.at);
  if (!there || !!there.when === tap.done) return null;
  return tap.done ? { do: 'takePill', id: tap.pill, at: tap.at, when: clock } : { do: 'untakePill', id: tap.pill, at: tap.at };
}
